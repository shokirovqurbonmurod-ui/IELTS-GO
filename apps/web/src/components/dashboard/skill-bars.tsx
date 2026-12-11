import type { DashboardResponse } from '@ea/shared';
import type { Dictionary } from '@/i18n';
import { ProgressBar } from '@/components/ui/progress';

export function SkillBars({ skills, t }: { skills: DashboardResponse['skills']; t: Dictionary }) {
  return (
    <ul className="space-y-3.5">
      {skills.map((s) => (
        <li key={s.skill}>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium text-ink">{t.skills[s.skill]}</span>
            <span className="tabular-nums text-ink-faint">{s.score}%</span>
          </div>
          <ProgressBar value={s.score} label={t.skills[s.skill]} />
        </li>
      ))}
    </ul>
  );
}
