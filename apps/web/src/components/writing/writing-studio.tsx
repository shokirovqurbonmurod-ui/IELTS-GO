'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, Clock, Cloud, CloudOff, Lightbulb, Send } from 'lucide-react';
import { writingMetrics, type AiStatus, type WritingTaskDetail } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button, LinkButton } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { TaskChart } from './task-chart';
import { WritingMetricsRow } from './metrics';
import { saveDraftAction, submitWritingAction } from '@/app/(focus)/write/actions';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function WritingStudio({ task, status }: { task: WritingTaskDetail; status: AiStatus }) {
  const { t } = useI18n();
  const w = t.writing;
  const router = useRouter();
  const [text, setText] = useState(task.draft?.text ?? '');
  const [save, setSave] = useState<'idle' | 'saving' | 'saved' | 'error'>(task.draft ? 'saved' : 'idle');
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const aiReady = status.available && status.used < status.limit;
  const [askAi, setAskAi] = useState(aiReady);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const lastSaved = useRef(task.draft?.text ?? '');
  const submitted = useRef(false);

  const m = writingMetrics(text);
  const pct = task.minWords ? Math.min(100, (m.words / task.minWords) * 100) : 100;
  const limit = task.timeLimitMin ? task.timeLimitMin * 60 : null;

  // The clock starts with the first keystroke and runs while the page is open.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  // Autosave 1.5 s after the learner stops typing.
  useEffect(() => {
    if (text === lastSaved.current) return;
    const id = setTimeout(async () => {
      if (submitted.current) return;
      setSave('saving');
      const r = await saveDraftAction(task.id, text);
      if (r.ok) {
        lastSaved.current = text;
        setSave('saved');
      } else setSave('error');
    }, 1500);
    return () => clearTimeout(id);
  }, [text, task.id]);

  // Warn before leaving with unsaved text.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (text !== lastSaved.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [text]);

  const submit = () => {
    if (m.words < task.minWords && !window.confirm(fmt(w.confirmShort, { n: m.words, min: task.minWords }))) return;
    submitted.current = true;
    start(async () => {
      setError(undefined);
      const r = await submitWritingAction(task.id, { text, seconds, feedback: aiReady ? askAi : true });
      if (r.ok) {
        lastSaved.current = text;
        const qs = new URLSearchParams({ new: '1', ...(r.data.xp ? { xp: String(r.data.xp) } : {}), ...(r.data.feedbackNote ? { note: r.data.feedbackNote } : {}) });
        router.push(`/writing/${r.data.id}?${qs}`);
      } else {
        submitted.current = false;
        setError(r.error);
      }
    });
  };

  return (
    <div className="pb-10" data-testid="writing-studio">
      <div className="mb-4 flex items-center gap-2">
        <LinkButton href="/writing" variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
          {w.back}
        </LinkButton>
      </div>

      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative flex flex-wrap gap-1.5">
          <Badge tone="brand">{task.level}</Badge>
          <Badge>{w.kinds[task.kind]}</Badge>
          <Badge>{fmt(w.minWords, { n: task.minWords })}</Badge>
          {task.timeLimitMin && <Badge>{fmt(w.minutes, { n: task.timeLimitMin })}</Badge>}
        </div>
        <h1 className="relative mt-3 font-display text-2xl font-bold tracking-tight">{task.title}</h1>
        <p className="relative mt-2 text-[16px] leading-relaxed">{task.prompt}</p>
        {task.chart && (
          <div className="relative mt-4">
            <TaskChart chart={task.chart} />
          </div>
        )}
        {task.tips.length > 0 && (
          <details className="relative mt-4 rounded-2xl bg-amber-500/10 px-4 py-3 text-sm" data-testid="tips">
            <summary className="flex cursor-pointer items-center gap-2 font-semibold">
              <Lightbulb className="size-4 text-amber-600" aria-hidden /> {w.tips}
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
              {task.tips.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </details>
        )}
      </Card>

      <Card className="mt-4 p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
          <span className={cn('font-semibold tabular-nums', m.words >= task.minWords ? 'text-success' : 'text-ink')} data-testid="word-count">
            {fmt(w.wordCount, { n: m.words, min: task.minWords })}
          </span>
          <ProgressBar value={pct} className="min-w-24 flex-1" label={w.progressLabel} />
          <span className={cn('inline-flex items-center gap-1 tabular-nums', limit && seconds > limit ? 'text-warning' : 'text-ink-soft')} data-testid="writing-timer">
            <Clock className="size-4" aria-hidden /> {clock(seconds)}
            {limit ? ` / ${clock(limit)}` : ''}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-ink-faint" data-testid="save-state" data-state={save} aria-live="polite">
            {save === 'error' ? <CloudOff className="size-3.5" aria-hidden /> : save === 'saved' ? <Check className="size-3.5" aria-hidden /> : <Cloud className="size-3.5" aria-hidden />}
            {save === 'saving' ? w.saving : save === 'saved' ? w.saved : save === 'error' ? w.saveError : w.autosave}
          </span>
        </div>
        {limit && seconds > limit && <p className="mb-2 rounded-xl bg-warning/10 px-3 py-2 text-sm">{w.overTime}</p>}
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (!running) setRunning(true);
          }}
          rows={task.minWords >= 150 ? 18 : 10}
          spellCheck={false}
          name="text"
          aria-label={w.editorLabel}
          placeholder={w.placeholder}
          className="w-full resize-y rounded-2xl border border-line-strong bg-surface px-4 py-3 font-[450] text-[16px] leading-7 outline-none focus:border-brand"
          data-testid="editor"
        />
        <p className="mt-1 text-xs text-ink-faint">{w.spellNote}</p>
        <div className="mt-4">
          <WritingMetricsRow m={m} />
        </div>
        <label className={cn('mt-5 flex items-start gap-2 text-sm', !aiReady && 'opacity-60')}>
          <input type="checkbox" checked={askAi && aiReady} disabled={!aiReady} onChange={(e) => setAskAi(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-brand)]" data-testid="ask-ai" />
          <span>
            {w.askAi}{' '}
            <span className="text-ink-faint">{!status.available ? w.aiOff : status.used >= status.limit ? w.aiLimit : fmt(w.aiLeft, { n: status.limit - status.used })}</span>
          </span>
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={submit} loading={pending} disabled={!text.trim()} icon={<Send className="size-4" aria-hidden />} data-testid="writing-submit">
            {w.submit}
          </Button>
          {pending && askAi && aiReady && <span className="text-sm text-ink-soft">{w.checking}</span>}
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
          </p>
        )}
      </Card>
    </div>
  );
}
