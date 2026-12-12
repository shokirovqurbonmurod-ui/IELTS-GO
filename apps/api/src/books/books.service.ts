import { BadRequestException, ConflictException, Injectable, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import {
  BOOK_MAX_PAGES,
  BOOK_PAGE_MAX_BYTES,
  DISPLAYABLE_LICENSES,
  sniffImageMime,
  type AdminBook,
  type BookReaderView,
  type BookSummary,
  type CreateBookDto,
  type ShelfCategory,
} from '@ea/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

const SHELF = ['STUDENT_BOOK', 'WORKBOOK', 'STUDENT_BOOK_ANSWERS', 'WORKBOOK_ANSWERS'] as const;

/** Students only ever see published, displayable (original or licensed) books that have pages. */
const visibleWhere = {
  status: 'PUBLISHED' as const,
  licenseStatus: { in: [...DISPLAYABLE_LICENSES] },
  pageCount: { gt: 0 },
  category: { in: [...SHELF] },
};

type BookRow = {
  id: string;
  title: string;
  category: string;
  description: string | null;
  publisher: string | null;
  pageCount: number;
  licenseStatus: string;
  level: { code: string } | null;
};

const summary = (b: BookRow): BookSummary => ({
  id: b.id,
  title: b.title,
  category: b.category as ShelfCategory,
  level: (b.level?.code ?? null) as BookSummary['level'],
  description: b.description,
  publisher: b.publisher,
  pageCount: b.pageCount,
  licenseStatus: b.licenseStatus as BookSummary['licenseStatus'],
});

/** PNG/JPEG/WebP dimensions from the header (no image library needed). */
function imageSize(b: Buffer, mime: string): { width: number; height: number } | null {
  try {
    if (mime === 'image/png') return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (mime === 'image/webp') {
      const chunk = b.toString('ascii', 12, 16);
      if (chunk === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
      if (chunk === 'VP8L') {
        const bits = b.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
      if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
      return null;
    }
    // JPEG: walk the markers to the SOF segment
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) return null;
      const marker = b[i + 1]!;
      const len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      i += 2 + len;
    }
  } catch {
    /* malformed header */
  }
  return null;
}

@Injectable()
export class BooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.prisma.client;
  }

  /* ----------------------------- students ----------------------------- */

  async list(category: ShelfCategory): Promise<BookSummary[]> {
    const rows = await this.db.book.findMany({
      where: { ...visibleWhere, category },
      include: { level: { select: { code: true } } },
      orderBy: [{ level: { sortOrder: 'asc' } }, { title: 'asc' }],
    });
    return rows.map(summary);
  }

  private async visible(id: string) {
    const b = await this.db.book.findFirst({ where: { id, ...visibleWhere }, include: { level: { select: { code: true } } } });
    if (!b) throw new NotFoundException({ message: 'Book not found', code: 'book.notFound' });
    return b;
  }

  async reader(id: string, viewer: string): Promise<BookReaderView> {
    return { ...summary(await this.visible(id)), viewer };
  }

  async page(id: string, n: number, isAdmin: boolean) {
    const book = isAdmin ? await this.db.book.findUnique({ where: { id }, select: { id: true } }) : await this.visible(id);
    if (!book) throw new NotFoundException({ message: 'Book not found', code: 'book.notFound' });
    const page = await this.db.bookPage.findUnique({ where: { bookId_pageNumber: { bookId: id, pageNumber: n } } });
    if (!page) throw new NotFoundException({ message: 'Page not found', code: 'book.pageNotFound' });
    return page;
  }

  /* ------------------------------ admin ------------------------------- */

  async adminList(): Promise<AdminBook[]> {
    const rows = await this.db.book.findMany({
      // Reference-only / external-link records are curriculum metadata, never readable books.
      where: { category: { in: [...SHELF] }, licenseStatus: { in: [...DISPLAYABLE_LICENSES] } },
      include: { level: { select: { code: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((b) => ({
      ...summary(b),
      status: b.status,
      licenseReference: b.licenseReference,
      createdAt: b.createdAt.toISOString(),
    }));
  }

  async create(actorId: string, dto: CreateBookDto) {
    const level = dto.level ? await this.db.level.findUnique({ where: { code: dto.level } }) : null;
    const slug = `${dto.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'book'}-${Date.now().toString(36)}`;
    const book = await this.db.book.create({
      data: {
        slug,
        title: dto.title,
        category: dto.category,
        levelId: level?.id ?? null,
        description: dto.description || null,
        publisher: dto.publisher || null,
        licenseStatus: dto.licenseStatus,
        licenseReference: dto.licenseReference || null,
        status: 'DRAFT',
      },
    });
    this.audit.log('book.create', {
      actorId,
      entityType: 'book',
      entityId: book.id,
      metadata: { title: dto.title, category: dto.category, licenseStatus: dto.licenseStatus, licenseReference: dto.licenseReference ?? null, rightsConfirmed: true },
    });
    return { id: book.id };
  }

  private async editable(id: string) {
    const b = await this.db.book.findUnique({ where: { id } });
    if (!b) throw new NotFoundException({ message: 'Book not found', code: 'book.notFound' });
    if (!(DISPLAYABLE_LICENSES as readonly string[]).includes(b.licenseStatus)) {
      throw new ConflictException({ message: 'Only original or licensed books can have pages', code: 'book.notDisplayable' });
    }
    return b;
  }

  async putPage(id: string, n: number, body: unknown) {
    await this.editable(id);
    if (!Number.isInteger(n) || n < 1 || n > BOOK_MAX_PAGES) throw new BadRequestException({ message: 'Bad page number', code: 'book.badPage' });
    if (!Buffer.isBuffer(body) || body.length === 0) throw new BadRequestException({ message: 'Image expected', code: 'book.badImage' });
    if (body.length > BOOK_PAGE_MAX_BYTES) throw new PayloadTooLargeException({ message: 'Page too large', code: 'book.pageTooLarge' });
    const mime = sniffImageMime(body);
    const size = mime && imageSize(body, mime);
    if (!mime || !size || size.width < 1 || size.height < 1) throw new BadRequestException({ message: 'Image expected', code: 'book.badImage' });

    const data = { mime, width: size.width, height: size.height, bytes: body.length, data: new Uint8Array(body) };
    await this.db.bookPage.upsert({
      where: { bookId_pageNumber: { bookId: id, pageNumber: n } },
      create: { bookId: id, pageNumber: n, ...data },
      update: data,
    });
    const pageCount = await this.db.bookPage.count({ where: { bookId: id } });
    await this.db.book.update({ where: { id }, data: { pageCount } });
    return { pageNumber: n, pageCount };
  }

  async setStatus(actorId: string, id: string, status: 'PUBLISHED' | 'DRAFT') {
    const b = await this.editable(id);
    if (status === 'PUBLISHED') {
      // Pages must be 1..N with no gaps before a book goes live.
      const max = await this.db.bookPage.aggregate({ where: { bookId: id }, _max: { pageNumber: true } });
      if (!b.pageCount || max._max.pageNumber !== b.pageCount) {
        throw new ConflictException({ message: 'Upload every page first', code: 'book.incomplete' });
      }
    }
    await this.db.book.update({ where: { id }, data: { status } });
    this.audit.log(status === 'PUBLISHED' ? 'book.publish' : 'book.unpublish', { actorId, entityType: 'book', entityId: id });
    return { id, status };
  }

  async remove(actorId: string, id: string) {
    const b = await this.db.book.findUnique({ where: { id } });
    if (!b || !(SHELF as readonly string[]).includes(b.category)) throw new NotFoundException({ message: 'Book not found', code: 'book.notFound' });
    await this.db.book.delete({ where: { id } });
    this.audit.log('book.delete', { actorId, entityType: 'book', entityId: id, metadata: { title: b.title } });
  }
}
