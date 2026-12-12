import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { NotebookEntry, Prisma } from '@ea/database';
import {
  NOTEBOOK_LIMIT, nextSrs, toLocalIsoDate,
  type NotebookEntryDto, type NotebookItem, type NotebookList, type NotebookLookup, type NotebookPatchDto, type NotebookQuery, type NotebookReviewResult, type NotebookStatus, type ReviewGrade,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';

/** XP for a correctly recalled notebook word, at most once per word per day. */
const REVIEW_XP = 1;
/** Cards per review session. */
const SESSION = 30;

const include = { word: { select: { id: true, partOfSpeech: true, level: { select: { code: true } } } } } satisfies Prisma.NotebookEntryInclude;
type Row = NotebookEntry & Prisma.NotebookEntryGetPayload<{ include: typeof include }>;

const key = (term: string) => term.trim().replace(/\s+/g, ' ').toLowerCase();
const uniqueTags = (tags?: string[]) => [...new Set((tags ?? []).filter(Boolean))];

function toItem(e: Row): NotebookItem {
  return {
    id: e.id,
    term: e.term,
    meaning: e.meaning,
    example: e.example,
    note: e.note,
    tags: e.tags,
    status: e.status as NotebookStatus,
    word: e.word ? { id: e.word.id, partOfSpeech: e.word.partOfSpeech, level: e.word.level?.code ?? null } : null,
    nextReviewAt: e.nextReviewAt?.toISOString() ?? null,
    lapses: e.lapses,
    createdAt: e.createdAt.toISOString(),
  };
}

/**
 * The learner's own word notebook: anything they want to remember, in their own words,
 * linked to the dictionary when the word exists there, and reviewed with the same SRS as the course words.
 */
@Injectable()
export class NotebookService {
  constructor(private readonly prisma: PrismaService) {}
  private get db() {
    return this.prisma.client;
  }

  async list(userId: string, q: NotebookQuery, now = new Date()): Promise<NotebookList> {
    const and: Prisma.NotebookEntryWhereInput[] = [];
    if (q.q) and.push({ OR: [{ term: { contains: q.q, mode: 'insensitive' } }, { meaning: { contains: q.q, mode: 'insensitive' } }, { example: { contains: q.q, mode: 'insensitive' } }] });
    if (q.tag) and.push({ tags: { has: q.tag.toLowerCase().replace(/^#/, '') } });
    // "Due" = never reviewed, or past its review time.
    if (q.status === 'DUE') and.push({ OR: [{ status: 'NEW' }, { nextReviewAt: { lte: now } }] });
    else if (q.status) and.push({ status: q.status });
    const where: Prisma.NotebookEntryWhereInput = { userId, AND: and };
    const orderBy: Prisma.NotebookEntryOrderByWithRelationInput[] =
      q.sort === 'az' ? [{ termKey: 'asc' }] : q.sort === 'due' ? [{ nextReviewAt: { sort: 'asc', nulls: 'first' } }, { createdAt: 'asc' }] : [{ createdAt: 'desc' }];
    const [rows, groups, due, allTags] = await Promise.all([
      this.db.notebookEntry.findMany({ where, orderBy, take: 500, include }),
      this.db.notebookEntry.groupBy({ by: ['status'], where: { userId }, _count: true }),
      this.db.notebookEntry.count({ where: { userId, OR: [{ status: 'NEW' }, { nextReviewAt: { lte: now } }] } }),
      this.db.notebookEntry.findMany({ where: { userId, tags: { isEmpty: false } }, select: { tags: true } }),
    ]);
    const count = (s: string) => groups.find((g) => g.status === s)?._count ?? 0;
    const tagCount = new Map<string, number>();
    for (const r of allTags) for (const t of r.tags) tagCount.set(t, (tagCount.get(t) ?? 0) + 1);
    return {
      items: rows.map(toItem),
      stats: {
        total: groups.reduce((s, g) => s + g._count, 0),
        due,
        new: count('NEW'),
        learning: count('LEARNING') + count('REVIEW'),
        mastered: count('MASTERED'),
      },
      tags: [...tagCount].map(([tag, n]) => ({ tag, count: n })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)),
      limit: NOTEBOOK_LIMIT,
    };
  }

  /** Dictionary suggestion for a term (meaning in the learner's language). */
  async lookup(userId: string, term: string): Promise<NotebookLookup | null> {
    const t = key(term);
    if (!t) return null;
    const [profile, word, mine] = await Promise.all([
      this.db.profile.findUnique({ where: { userId }, select: { locale: true } }),
      this.db.vocabularyWord.findFirst({
        where: { lemma: { equals: t, mode: 'insensitive' }, status: 'PUBLISHED', isDemo: false },
        include: { level: { select: { code: true } }, translations: { where: { isPrimary: true } }, examples: { orderBy: { sortOrder: 'asc' }, take: 1 } },
      }),
      this.db.notebookEntry.findUnique({ where: { userId_termKey: { userId, termKey: t } }, select: { id: true } }),
    ]);
    if (!word) return null;
    const locale = profile?.locale ?? 'uz';
    const tr = word.translations.find((x) => x.locale === locale) ?? word.translations.find((x) => x.locale === 'uz') ?? word.translations[0];
    return {
      wordId: word.id,
      lemma: word.lemma,
      partOfSpeech: word.partOfSpeech,
      level: word.level?.code ?? null,
      meaning: tr?.translation ?? tr?.definition ?? '',
      example: word.examples[0]?.sentence ?? null,
      inNotebook: !!mine,
    };
  }

  private async linkFor(term: string) {
    const w = await this.db.vocabularyWord.findFirst({ where: { lemma: { equals: key(term), mode: 'insensitive' }, status: 'PUBLISHED', isDemo: false }, select: { id: true } });
    return w?.id ?? null;
  }

  async create(userId: string, dto: NotebookEntryDto): Promise<NotebookItem> {
    const total = await this.db.notebookEntry.count({ where: { userId } });
    if (total >= NOTEBOOK_LIMIT) throw new ConflictException({ message: 'Notebook is full', code: 'notebook.full' });
    const termKey = key(dto.term);
    if (await this.db.notebookEntry.findUnique({ where: { userId_termKey: { userId, termKey } }, select: { id: true } })) {
      throw new ConflictException({ message: 'Already in the notebook', code: 'notebook.duplicate' });
    }
    const e = await this.db.notebookEntry.create({
      data: { userId, term: dto.term.trim(), termKey, meaning: dto.meaning, example: dto.example || null, note: dto.note || null, tags: uniqueTags(dto.tags), wordId: await this.linkFor(dto.term) },
      include,
    });
    return toItem(e);
  }

  /** Adds a dictionary word with its translation and example. */
  async addWord(userId: string, wordId: string): Promise<NotebookItem> {
    const word = await this.db.vocabularyWord.findFirst({ where: { id: wordId, status: 'PUBLISHED', isDemo: false }, select: { lemma: true } });
    if (!word) throw new NotFoundException({ message: 'Word not found', code: 'vocab.word' });
    const l = await this.lookup(userId, word.lemma);
    return this.create(userId, { term: word.lemma, meaning: l?.meaning || word.lemma, example: l?.example ?? null, tags: [] });
  }

  private async own(userId: string, id: string) {
    const e = await this.db.notebookEntry.findFirst({ where: { id, userId } });
    if (!e) throw new NotFoundException({ message: 'Entry not found', code: 'notebook.notFound' });
    return e;
  }

  async update(userId: string, id: string, dto: NotebookPatchDto): Promise<NotebookItem> {
    const prev = await this.own(userId, id);
    const data: Prisma.NotebookEntryUncheckedUpdateInput = {};
    if (dto.term !== undefined && key(dto.term) !== prev.termKey) {
      const termKey = key(dto.term);
      if (await this.db.notebookEntry.findUnique({ where: { userId_termKey: { userId, termKey } }, select: { id: true } })) {
        throw new ConflictException({ message: 'Already in the notebook', code: 'notebook.duplicate' });
      }
      Object.assign(data, { term: dto.term.trim(), termKey, wordId: await this.linkFor(dto.term) });
    }
    if (dto.meaning !== undefined) data.meaning = dto.meaning;
    if (dto.example !== undefined) data.example = dto.example || null;
    if (dto.note !== undefined) data.note = dto.note || null;
    if (dto.tags !== undefined) data.tags = uniqueTags(dto.tags);
    return toItem(await this.db.notebookEntry.update({ where: { id }, data, include }));
  }

  async remove(userId: string, id: string) {
    await this.own(userId, id);
    await this.db.notebookEntry.delete({ where: { id } });
  }

  /** Due cards first (oldest due first), then new ones. */
  async reviewQueue(userId: string, now = new Date()): Promise<NotebookItem[]> {
    const [due, fresh] = await Promise.all([
      this.db.notebookEntry.findMany({ where: { userId, status: { not: 'NEW' }, nextReviewAt: { lte: now } }, orderBy: { nextReviewAt: 'asc' }, take: SESSION, include }),
      this.db.notebookEntry.findMany({ where: { userId, status: 'NEW' }, orderBy: { createdAt: 'asc' }, take: SESSION, include }),
    ]);
    return [...due, ...fresh].slice(0, SESSION).map(toItem);
  }

  async review(userId: string, id: string, grade: ReviewGrade, now = new Date()): Promise<NotebookReviewResult> {
    const prev = await this.own(userId, id);
    const next = nextSrs({ repetitions: prev.repetitions, intervalDays: prev.intervalDays, easeFactor: Number(prev.easeFactor), lapses: prev.lapses }, grade);
    // "again" brings the card back in 10 minutes; otherwise in whole days.
    const nextReviewAt = next.intervalDays === 0 ? new Date(now.getTime() + 10 * 60_000) : new Date(now.getTime() + next.intervalDays * 86_400_000);
    const profile = await this.db.profile.findUnique({ where: { userId }, select: { timezone: true } });
    const today = toLocalIsoDate(now, profile?.timezone ?? 'Asia/Tashkent');
    const date = new Date(`${today}T00:00:00Z`);
    return this.db.$transaction(async (tx) => {
      const e = await tx.notebookEntry.update({
        where: { id },
        data: { status: next.status, repetitions: next.repetitions, intervalDays: next.intervalDays, easeFactor: next.easeFactor, lapses: next.lapses, lastReviewedAt: now, nextReviewAt },
        include,
      });
      let xp = 0;
      if (grade === 'good' || grade === 'easy') {
        const r = await tx.xpEvent.createMany({ data: [{ userId, reason: 'VOCAB_REVIEW', amount: REVIEW_XP, sourceType: 'notebook', sourceId: `${id}:${today}` }], skipDuplicates: true });
        xp = r.count * REVIEW_XP;
      }
      await tx.dailyActivity.upsert({
        where: { userId_date: { userId, date } },
        create: { userId, date, wordsReviewed: 1, xp },
        update: { wordsReviewed: { increment: 1 }, xp: { increment: xp } },
      });
      return { item: toItem(e), xp };
    });
  }

  /** Everything, for the CSV export. */
  async all(userId: string): Promise<NotebookItem[]> {
    const rows = await this.db.notebookEntry.findMany({ where: { userId }, orderBy: { termKey: 'asc' }, include });
    return rows.map(toItem);
  }
}
