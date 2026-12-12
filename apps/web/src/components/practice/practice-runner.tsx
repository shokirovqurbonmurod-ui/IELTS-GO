'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Eye, Gauge, Headphones, Info, Pause, Play, RotateCcw, Send, Square, XCircle } from 'lucide-react';
import type { PracticeKind, PracticeResult, PracticeView } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button, LinkButton } from '@/components/ui/button';
import { ProgressRing } from '@/components/ui/progress';
import { QuestionInput, isAnswered, tfngLabel, toApiValue } from '@/components/learning/lesson-player';
import { pick } from '@/components/learning/lesson-blocks';
import { parseScript, speakLines, stopSpeaking, useSpeechSupported } from '@/components/learning/speech';
import { checkPracticeAction } from '@/app/(focus)/practice/actions';

type Answers = Record<string, string | null>;

/** Paragraphs; a leading "A." becomes a bold paragraph letter (IELTS style). */
function Passage({ body }: { body: string }) {
  return (
    <div className="space-y-4 text-[16px] leading-7" data-testid="passage">
      {body.split(/\n\s*\n/).map((para, i) => {
        const m = /^([A-H])\.\s+([\s\S]*)$/.exec(para.trim());
        return (
          <p key={i}>
            {m && <b className="mr-2 text-brand">{m[1]}</b>}
            {m ? m[2] : para}
          </p>
        );
      })}
    </div>
  );
}

function Transcript({ script }: { script: string }) {
  return (
    <ol className="space-y-2 text-[15px] leading-relaxed" data-testid="transcript">
      {parseScript(script).map((l, i) => (
        <li key={i}>
          {l.speaker && <b className="mr-1.5">{l.speaker}:</b>}
          {l.text}
        </li>
      ))}
    </ol>
  );
}

function Player({ script, maxPlays }: { script: string; maxPlays: number | null }) {
  const { t } = useI18n();
  const p = t.practice;
  const supported = useSpeechSupported();
  const lines = parseScript(script);
  const [state, setState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [line, setLine] = useState(0);
  const [plays, setPlays] = useState(0);
  const [slow, setSlow] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  const left = maxPlays == null ? null : maxPlays - plays;

  if (!supported) return <p className="rounded-xl bg-warning/10 px-4 py-3 text-sm" data-testid="no-audio">{p.noAudio}</p>;

  const play = () => {
    if (state === 'paused') {
      window.speechSynthesis.resume();
      setState('playing');
      return;
    }
    if (left === 0) return;
    setPlays((n) => n + 1);
    setState('playing');
    setLine(0);
    speakLines(lines, { rate: slow ? 0.8 : 0.95, onLine: setLine, onEnd: () => setState('idle') });
  };

  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-4" data-testid="player" data-state={state}>
      <div className="flex flex-wrap items-center gap-3">
        {state === 'playing' ? (
          <Button
            variant="secondary"
            onClick={() => {
              window.speechSynthesis.pause();
              setState('paused');
            }}
            icon={<Pause className="size-4" aria-hidden />}
          >
            {p.pause}
          </Button>
        ) : (
          <Button onClick={play} disabled={left === 0 && state !== 'paused'} icon={<Play className="size-4" aria-hidden />} data-testid="play">
            {state === 'paused' ? p.resume : plays ? p.replay : p.play}
          </Button>
        )}
        {state !== 'idle' && (
          <Button
            variant="ghost"
            onClick={() => {
              stopSpeaking();
              setState('idle');
            }}
            icon={<Square className="size-4" aria-hidden />}
          >
            {p.stop}
          </Button>
        )}
        <button
          type="button"
          onClick={() => setSlow((s) => !s)}
          aria-pressed={slow}
          disabled={state !== 'idle'}
          className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-50', slow ? 'border-brand bg-brand/10 text-brand' : 'border-line text-ink-soft')}
        >
          <Gauge className="size-3.5" aria-hidden /> {p.slow}
        </button>
        <span className="ml-auto text-xs text-ink-soft" data-testid="plays-left">
          {left == null ? p.playsAny : fmt(p.playsLeft, { n: left })}
        </span>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>
        {lines.map((_, i) => (
          <span key={i} className={cn('h-1.5 flex-1 rounded-full', state !== 'idle' && i <= line ? 'bg-brand' : 'bg-surface-muted')} />
        ))}
      </div>
      {maxPlays != null && <p className="mt-2 text-xs text-ink-faint">{p.examMode}</p>}
    </div>
  );
}

export function PracticeRunner({ view, kind }: { view: PracticeView; kind: PracticeKind }) {
  const { t, locale } = useI18n();
  const p = t.practice;
  const lp = t.learning.player;
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const [showText, setShowText] = useState(false);
  const [round, setRound] = useState(0);
  const started = useRef(0);
  useEffect(() => {
    started.current = Date.now();
  }, []);

  const answered = view.questionList.filter((q) => isAnswered(q, answers[q.id])).length;
  const byId = new Map(result?.items.map((i) => [i.questionId, i]));

  const check = () => {
    const missing = view.questionList.length - answered;
    if (missing > 0 && !window.confirm(fmt(p.confirmMissing, { n: missing }))) return;
    start(async () => {
      setError(undefined);
      stopSpeaking();
      const r = await checkPracticeAction(
        kind,
        view.id,
        view.questionList.map((q) => ({ questionId: q.id, value: toApiValue(q, answers[q.id] ?? null) })),
        (Date.now() - started.current) / 1000,
      );
      if (r.ok) {
        setResult(r.data);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else setError(r.error);
    });
  };
  const retry = () => {
    setResult(null);
    setAnswers({});
    setShowText(false);
    setRound((r) => r + 1);
    started.current = Date.now();
  };

  return (
    <div className="pb-10" data-testid="practice" data-kind={kind}>
      <LinkButton href={`/${kind}`} variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
        {p[kind].back}
      </LinkButton>

      {result && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="mt-3 flex flex-wrap items-center gap-5 p-6" data-testid="practice-result">
            <ProgressRing value={result.scorePct} size={110} label={p.score}>
              <span className="font-display text-2xl font-bold" data-testid="score-pct">{Math.round(result.scorePct)}%</span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-bold">{result.scorePct >= 80 ? p.great : result.scorePct >= 50 ? p.good : p.keepGoing}</h2>
              <p className="text-sm text-ink-soft">{fmt(p.scoreLine, { correct: result.correct, total: result.total })}</p>
              {result.xp > 0 && <Badge tone="success" className="mt-2">+{result.xp} XP</Badge>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={retry} icon={<RotateCcw className="size-4" aria-hidden />} data-testid="practice-retry">
                {p.retry}
              </Button>
              <LinkButton href={`/${kind}`} variant="secondary">
                {p[kind].back}
              </LinkButton>
            </div>
          </Card>
        </motion.div>
      )}

      <Card className="mt-3 p-6 sm:p-8">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="brand">{view.level}</Badge>
          {view.ielts && <Badge>IELTS</Badge>}
          {view.minutes && <Badge>{fmt(p.minutes, { n: view.minutes })}</Badge>}
        </div>
        <h1 className="mt-3 font-display text-2xl font-bold tracking-tight">{view.title}</h1>
        {kind === 'reading' && view.body && (
          <div className="mt-4 max-h-[55vh] overflow-y-auto rounded-2xl border border-line bg-surface/60 p-5 [scrollbar-gutter:stable]">
            <Passage body={view.body} />
          </div>
        )}
        {kind === 'listening' && view.script && (
          <div className="mt-4 space-y-3">
            <p className="flex items-center gap-2 text-sm text-ink-soft">
              <Headphones className="size-4" aria-hidden /> {p.listenFirst}
            </p>
            <Player key={round} script={view.script} maxPlays={result ? null : view.maxPlays} />
            {(result || showText) && (
              <div className="rounded-2xl border border-line bg-surface/60 p-5">
                <h2 className="mb-2 font-display font-semibold">{p.transcript}</h2>
                <Transcript script={view.script} />
              </div>
            )}
            {!result && !showText && (
              <button type="button" className="inline-flex items-center gap-1.5 text-xs text-ink-faint underline" onClick={() => window.confirm(p.peekConfirm) && setShowText(true)}>
                <Eye className="size-3.5" aria-hidden /> {p.peek}
              </button>
            )}
          </div>
        )}
      </Card>

      <Card className="mt-4 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">{p.questions}</h2>
          {!result && <span className="text-sm text-ink-soft" data-testid="answered">{fmt(p.answered, { n: answered, total: view.questionList.length })}</span>}
        </div>
        <ol className="mt-4 space-y-6">
          {view.questionList.map((q, n) => {
            const it = byId.get(q.id);
            return (
              <li key={q.id} className="flex gap-3" data-testid="practice-q" data-correct={it ? String(it.correct) : undefined}>
                <span className={cn('grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold', it ? (it.correct ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger') : 'bg-surface-muted text-ink-soft')}>
                  {it ? it.correct ? <CheckCircle2 className="size-4" aria-hidden /> : <XCircle className="size-4" aria-hidden /> : n + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <QuestionInput q={q} value={answers[q.id] ?? null} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} disabled={!!result || pending} correct={it?.correct} />
                  {it && !it.correct && it.expected && <p className="mt-2 text-sm text-ink-soft">{fmt(lp.correctAnswer, { answer: tfngLabel(it.expected, lp.tfng) })}</p>}
                  {it?.explanation && <p className="mt-1 text-sm text-ink-soft">{pick(it.explanation, locale)}</p>}
                </div>
              </li>
            );
          })}
        </ol>
        {!result && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button onClick={check} loading={pending} disabled={answered === 0} icon={<Send className="size-4" aria-hidden />} data-testid="practice-check">
              {p.check}
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
          </p>
        )}
        <p className="mt-6 flex gap-2 text-xs text-ink-faint">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {p.estimate}
        </p>
      </Card>
    </div>
  );
}
