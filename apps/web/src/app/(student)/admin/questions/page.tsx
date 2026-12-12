import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { PERMISSIONS, SKILLS, adminQuestionsQuerySchema, type AdminQuestionRow, type Paged } from '@ea/shared';
import { apiFetch } from '@/lib/api';
import { requirePermission } from '@/lib/permissions';
import { getDictionary } from '@/i18n';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button } from '@/components/ui/button';
import { PageTitle } from '@/components/admin/bars';
import { Pager, selectClass } from '@/components/admin/pager';

export const metadata: Metadata = { title: 'Question bank' };

const TYPES = ['MULTIPLE_CHOICE', 'MULTI_SELECT', 'TRUE_FALSE_NOT_GIVEN', 'GAP_FILL', 'MATCHING', 'MATCHING_HEADINGS', 'ORDERING', 'SHORT_ANSWER', 'SENTENCE_TRANSFORMATION', 'ERROR_CORRECTION', 'OPEN_WRITING', 'SPEAKING_RESPONSE'];
const human = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

export default async function QuestionsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission(PERMISSIONS.QUESTION_BANK_MANAGE);
  const parsed = adminQuestionsQuerySchema.safeParse(await searchParams);
  const q = parsed.success ? parsed.data : { page: 1 };
  const params = {
    q: q.q || undefined,
    type: q.type && TYPES.includes(q.type) ? q.type : undefined,
    skill: q.skill && (SKILLS as readonly string[]).includes(q.skill) ? q.skill : undefined,
  };
  const qs = new URLSearchParams(Object.entries({ ...params, page: String(q.page) }).filter((e): e is [string, string] => !!e[1]));
  const [{ t }, data] = await Promise.all([getDictionary(), apiFetch<Paged<AdminQuestionRow>>(`/admin/questions?${qs.toString()}`)]);
  const x = t.adminx.questions;
  const skills = t.learning.types as Record<string, string>;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title={x.title} subtitle={x.subtitle} />
      <form className="mt-6 flex flex-wrap items-center gap-2" role="search">
        <input name="q" defaultValue={params.q} placeholder={x.search} aria-label={x.search} className={`${selectClass} min-w-56 flex-1`} />
        <select name="type" defaultValue={params.type ?? ''} className={selectClass} aria-label={x.allTypes}>
          <option value="">{x.allTypes}</option>
          {TYPES.map((ty) => (
            <option key={ty} value={ty}>
              {human(ty)}
            </option>
          ))}
        </select>
        <select name="skill" defaultValue={params.skill ?? ''} className={selectClass} aria-label={x.allSkills}>
          <option value="">{x.allSkills}</option>
          {SKILLS.map((s) => (
            <option key={s} value={s}>
              {skills[s] ?? s}
            </option>
          ))}
        </select>
        <Button type="submit" variant="secondary" size="sm" className="h-10" aria-label={x.search} icon={<Search className="size-4" aria-hidden />} />
      </form>
      <Card className="mt-4 p-0">
        {data.items.length === 0 ? (
          <p className="p-5 text-sm text-ink-faint">{x.empty}</p>
        ) : (
          <ul className="divide-y divide-line" data-testid="question-list">
            {data.items.map((r) => (
              <li key={r.id} className="px-4 py-3">
                <p className="text-sm">{r.prompt}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                  <Badge>{human(r.type)}</Badge>
                  <Badge tone="brand">{skills[r.skill] ?? r.skill}</Badge>
                  {r.level && <Badge>{r.level}</Badge>}
                  <Badge tone={r.status === 'PUBLISHED' ? 'success' : 'neutral'}>{t.adminx.status[r.status]}</Badge>
                  <span className="text-ink-faint">
                    {'★'.repeat(r.difficulty)} · {fmt(x.used, { n: r.usedIn })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Pager t={t} base="/admin/questions" params={params} page={data.page} pageSize={data.pageSize} total={data.total} />
    </div>
  );
}
