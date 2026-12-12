'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Info, Keyboard, Mic, RotateCcw, Send, Sparkles, Square, Timer, Volume2 } from 'lucide-react';
import { speakingMetrics, type AiStatus, type SpeakingAttemptView, type SpeakingMetrics, type SpeakingTaskView } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { cn } from '@/lib/cn';
import { tashkentDateTime } from '@/lib/format';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/misc';
import { Button, LinkButton } from '@/components/ui/button';
import { ProgressBar, ProgressRing } from '@/components/ui/progress';
import { speakLines, stopSpeaking, useRecognitionSupported, useSpeechSupported } from '@/components/learning/speech';
import { submitSpeakingAction } from '@/app/(focus)/speak/actions';

/* Minimal Web Speech API typing (not in every TS DOM lib). */
interface RecResult { isFinal: boolean; 0: { transcript: string } }
interface RecEvent { resultIndex: number; results: ArrayLike<RecResult> }
interface Rec {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: RecEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}
type RecCtor = new () => Rec;
const recognizer = (): RecCtor | null =>
  typeof window === 'undefined' ? null : ((window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: RecCtor }).webkitSpeechRecognition ?? null);

type Stage = 'intro' | 'prep' | 'record' | 'review' | 'result';
const mmss = (s: number) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(1, '0')}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

function Metrics({ m, t }: { m: SpeakingMetrics; t: ReturnType<typeof useI18n>['t'] }) {
  const s = t.speaking.metrics;
  const items: [string, string | number, string?][] = [
    [s.words, m.words],
    [s.wpm, m.wpm, m.wpm >= 90 && m.wpm <= 160 ? 'good' : 'hint'],
    [s.variety, `${Math.round(m.variety * 100)}%`],
    [s.sentence, m.avgSentence],
    [s.fillers, m.fillers, m.fillers <= 2 ? 'good' : 'hint'],
    [s.longWords, m.longWords],
  ];
  return (
    <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6" data-testid="speaking-metrics">
      {items.map(([k, v, tone]) => (
        <div key={k} className="rounded-2xl border border-line bg-surface/60 px-3 py-2 text-center">
          <dd className={cn('font-display text-xl font-bold tabular-nums', tone === 'good' && 'text-success', tone === 'hint' && 'text-warning')}>{v}</dd>
          <dt className="text-[11px] leading-tight text-ink-soft">{k}</dt>
        </div>
      ))}
    </dl>
  );
}

export function SpeakingStudio({ task, status, history: initialHistory }: { task: SpeakingTaskView; status: AiStatus; history: SpeakingAttemptView[] }) {
  const { t } = useI18n();
  const s = t.speaking;
  const voice = useSpeechSupported();
  const [stage, setStage] = useState<Stage>('intro');
  const [typed, setTyped] = useState(false);
  const [left, setLeft] = useState(task.prepSeconds);
  const [elapsed, setElapsed] = useState(0);
  const [finalText, setFinalText] = useState('');
  const [interim, setInterim] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [askAi, setAskAi] = useState(status.available && status.used < status.limit);
  const [result, setResult] = useState<SpeakingAttemptView | null>(null);
  const [history, setHistory] = useState(initialHistory);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const rec = useRef<Rec | null>(null);
  const media = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recording = useRef(false);
  const startedAt = useRef(0);
  const canRecognize = useRecognitionSupported();
  const typedRef = useRef(false);
  const aiReady = status.available && status.used < status.limit;

  const release = useCallback(() => {
    recording.current = false;
    try {
      rec.current?.stop();
    } catch {
      /* already stopped */
    }
    if (media.current?.state === 'recording') media.current.stop();
    stream.current?.getTracks().forEach((tr) => tr.stop());
  }, []);
  useEffect(() => () => {
    release();
    stopSpeaking();
  }, [release]);

  const stop = useCallback(() => {
    if (!recording.current && stage !== 'record') return;
    setElapsed(Math.round((Date.now() - startedAt.current) / 1000));
    release();
    setInterim('');
    setStage('review');
  }, [release, stage]);

  const record = async () => {
    setError(undefined);
    stopSpeaking();
    setFinalText('');
    setInterim('');
    setAudioUrl(null);
    const Ctor = typedRef.current ? null : recognizer();
    if (Ctor) {
      try {
        stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        setError('speaking.mic');
        return;
      }
      try {
        const chunks: Blob[] = [];
        const mr = new MediaRecorder(stream.current);
        mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        mr.onstop = () => setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || 'audio/webm' })));
        mr.start();
        media.current = mr;
      } catch {
        /* playback is optional */
      }
      const r = new Ctor();
      r.lang = 'en-US';
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        let fin = '';
        let mid = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i]!;
          if (res.isFinal) fin += res[0].transcript + ' ';
          else mid += res[0].transcript;
        }
        if (fin) setFinalText((x) => (x + ' ' + fin).replace(/\s+/g, ' ').trimStart());
        setInterim(mid);
      };
      r.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          setError('speaking.mic');
          release();
          setStage('intro');
        }
      };
      // Chrome ends recognition after a pause: keep listening until the learner stops.
      r.onend = () => {
        if (recording.current) {
          try {
            r.start();
          } catch {
            /* restarting too fast */
          }
        }
      };
      rec.current = r;
      r.start();
    }
    recording.current = true;
    startedAt.current = Date.now();
    setElapsed(0);
    setLeft(task.speakSeconds);
    setStage('record');
  };

  // Countdown for preparation and speaking; when it reaches zero the next step runs.
  const onTimeUp = useRef<() => void>(() => {});
  useEffect(() => {
    onTimeUp.current = () => {
      if (stage === 'prep') void record();
      else if (stage === 'record') stop();
    };
  });
  useEffect(() => {
    if (stage !== 'prep' && stage !== 'record') return;
    const total = stage === 'prep' ? task.prepSeconds : task.speakSeconds;
    const from = Date.now();
    const id = setInterval(() => {
      const passed = Math.floor((Date.now() - from) / 1000);
      setLeft(total - passed);
      if (stage === 'record') setElapsed(Math.round((Date.now() - startedAt.current) / 1000));
      if (passed >= total) {
        clearInterval(id);
        onTimeUp.current();
      }
    }, 250);
    return () => clearInterval(id);
  }, [stage, task.prepSeconds, task.speakSeconds]);

  const begin = (asText: boolean) => {
    typedRef.current = asText;
    setTyped(asText);
    setError(undefined);
    if (task.prepSeconds > 0) {
      setLeft(task.prepSeconds);
      setStage('prep');
    } else void record();
  };

  const transcript = (finalText + (interim ? ' ' + interim : '')).trim();

  const submit = () =>
    start(async () => {
      setError(undefined);
      const r = await submitSpeakingAction(task.id, { transcript: finalText.trim(), durationSec: Math.max(elapsed, 1), feedback: aiReady ? askAi : true });
      if (r.ok) {
        setResult(r.data);
        setHistory((h) => [r.data, ...h]);
        setStage('result');
      } else setError(r.error);
    });

  const again = () => {
    setResult(null);
    setFinalText('');
    setAudioUrl(null);
    setStage('intro');
  };

  const fb = result?.feedback;
  const crit = s.criteria as Record<string, string>;

  return (
    <div className="pb-10" data-testid="studio" data-stage={stage}>
      <div className="mb-4 flex items-center gap-2">
        <LinkButton href="/speaking" variant="ghost" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
          {s.back}
        </LinkButton>
      </div>

      {/* Task card */}
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-fuchsia-500/15 blur-3xl" />
        <div className="relative flex flex-wrap gap-1.5">
          <Badge tone="brand">{task.level}</Badge>
          <Badge>{s.parts[(task.ieltsPart ? String(task.ieltsPart) : 'general') as keyof typeof s.parts]}</Badge>
        </div>
        <h1 className="relative mt-3 font-display text-2xl font-bold tracking-tight">{task.title}</h1>
        <p className="relative mt-2 text-[17px] leading-relaxed">{task.prompt}</p>
        {task.cueCard && (
          <div className="relative mt-4 rounded-2xl border border-dashed border-line-strong p-4" data-testid="cue-card">
            <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">{s.youShouldSay}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {task.cueCard.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}
        {voice && (
          <button type="button" onClick={() => speakLines([{ text: [task.prompt, ...(task.cueCard ?? [])].join('. ') }])} className="relative mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
            <Volume2 className="size-4" aria-hidden /> {s.listenTask}
          </button>
        )}
      </Card>

      {/* Stage panel */}
      <Card className="mt-4 p-6 sm:p-8">
        {stage === 'intro' && (
          <div className="text-center">
            <motion.span initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="mx-auto grid size-20 place-items-center rounded-full bg-gradient-to-br from-fuchsia-500 to-brand text-white shadow-xl">
              <Mic className="size-9" aria-hidden />
            </motion.span>
            <p className="mx-auto mt-4 max-w-md text-sm text-ink-soft">
              {task.prepSeconds > 0 ? fmt(s.introPrep, { prep: task.prepSeconds, speak: task.speakSeconds }) : fmt(s.intro, { speak: task.speakSeconds })}
            </p>
            {!canRecognize && <p className="mx-auto mt-3 max-w-md rounded-xl bg-warning/10 px-3 py-2 text-sm">{s.noRecognition}</p>}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button size="lg" onClick={() => begin(!canRecognize)} icon={<Mic className="size-5" aria-hidden />} data-testid="studio-start">
                {canRecognize ? s.start : s.startTyped}
              </Button>
              {canRecognize && (
                <Button size="lg" variant="ghost" onClick={() => begin(true)} icon={<Keyboard className="size-5" aria-hidden />} data-testid="studio-typed">
                  {s.typeInstead}
                </Button>
              )}
            </div>
          </div>
        )}

        {stage === 'prep' && (
          <div className="text-center" data-testid="studio-prep">
            <ProgressRing value={(left / task.prepSeconds) * 100} size={140} label={s.prepTime}>
              <span className="font-display text-3xl font-bold tabular-nums">{mmss(left)}</span>
            </ProgressRing>
            <p className="mt-3 font-medium">{s.prepNow}</p>
            <Button className="mt-4" variant="secondary" onClick={() => void record()} icon={<Timer className="size-4" aria-hidden />}>
              {s.skipPrep}
            </Button>
          </div>
        )}

        {stage === 'record' && (
          <div data-testid="studio-record">
            <div className="flex items-center gap-4">
              <span className="relative grid size-14 shrink-0 place-items-center rounded-full bg-danger text-white">
                <span className="absolute inset-0 animate-ping rounded-full bg-danger/40" aria-hidden />
                <Mic className="relative size-6" aria-hidden />
              </span>
              <div className="flex-1">
                <p className="font-semibold">{typed ? s.typing : s.recording}</p>
                <ProgressBar value={((task.speakSeconds - left) / task.speakSeconds) * 100} className="mt-1.5" label={s.timeLeft} />
              </div>
              <span className="font-mono text-2xl font-bold tabular-nums" data-testid="studio-timer">{mmss(left)}</span>
            </div>
            {typed ? (
              <textarea
                autoFocus
                value={finalText}
                onChange={(e) => setFinalText(e.target.value)}
                rows={6}
                placeholder={s.typePlaceholder}
                aria-label={s.typePlaceholder}
                name="transcript"
                className="mt-5 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-[15px] outline-none focus:border-brand"
              />
            ) : (
              <p className="mt-5 min-h-28 rounded-2xl bg-surface-muted/70 px-4 py-3 text-[17px] leading-relaxed" data-testid="live-transcript" aria-live="polite">
                {finalText}
                {interim && <span className="text-ink-faint"> {interim}</span>}
                {!transcript && <span className="text-ink-faint">{s.listening}</span>}
              </p>
            )}
            <div className="mt-4 flex justify-center">
              <Button size="lg" variant="secondary" onClick={stop} icon={<Square className="size-4" aria-hidden />} data-testid="studio-stop">
                {s.stop}
              </Button>
            </div>
          </div>
        )}

        {stage === 'review' && (
          <div data-testid="studio-review">
            <h2 className="font-display text-lg font-semibold">{s.reviewTitle}</h2>
            <p className="text-sm text-ink-soft">{typed ? s.reviewTyped : s.reviewText}</p>
            {audioUrl && <audio controls src={audioUrl} className="mt-3 w-full" data-testid="playback" />}
            <textarea
              value={finalText}
              onChange={(e) => setFinalText(e.target.value)}
              rows={5}
              name="transcript"
              aria-label={s.transcript}
              className="mt-3 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-[15px] leading-relaxed outline-none focus:border-brand"
            />
            <div className="mt-3">
              <Metrics m={speakingMetrics(finalText, Math.max(elapsed, 1))} t={t} />
            </div>
            <label className={cn('mt-4 flex items-start gap-2 text-sm', !aiReady && 'opacity-60')}>
              <input type="checkbox" checked={askAi && aiReady} disabled={!aiReady} onChange={(e) => setAskAi(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-brand)]" data-testid="ask-ai" />
              <span>
                {s.askAi}{' '}
                <span className="text-ink-faint">
                  {!status.available ? s.aiOff : status.used >= status.limit ? s.aiLimit : fmt(s.aiLeft, { n: status.limit - status.used })}
                </span>
              </span>
            </label>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={submit} loading={pending} disabled={!finalText.trim()} icon={<Send className="size-4" aria-hidden />} data-testid="studio-submit">
                {s.submit}
              </Button>
              <Button variant="ghost" onClick={again} icon={<RotateCcw className="size-4" aria-hidden />}>
                {s.redo}
              </Button>
            </div>
          </div>
        )}

        {stage === 'result' && result && (
          <div data-testid="studio-result">
            <div className="flex flex-wrap items-center gap-5">
              {fb ? (
                <ProgressRing value={((fb.band ?? 0) / 9) * 100 || 60} size={120} label={s.estimate}>
                  <span className="text-center">
                    <span className="block font-display text-3xl font-bold" data-testid="band">{fb.band ?? fb.cefr}</span>
                    <span className="block text-[10px] uppercase tracking-wider text-ink-faint">{fb.band != null ? 'band' : 'CEFR'}</span>
                  </span>
                </ProgressRing>
              ) : (
                <span className="grid size-16 place-items-center rounded-full bg-success/15 text-success">
                  <CheckCircle2 className="size-8" aria-hidden />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl font-bold">{s.done}</h2>
                {result.xp > 0 && <Badge tone="success" className="mt-1">+{result.xp} XP</Badge>}
                {fb ? (
                  <p className="mt-2 text-sm" data-testid="fb-summary">{fb.summary}</p>
                ) : (
                  <p className="mt-2 text-sm text-ink-soft" data-testid="fb-note">{s.notes[result.feedbackNote ?? 'skipped']}</p>
                )}
              </div>
            </div>
            <div className="mt-5">
              <Metrics m={result.metrics} t={t} />
            </div>

            {fb && (
              <>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {fb.criteria.map((c) => (
                    <div key={c.key} className="rounded-2xl border border-line p-4">
                      <p className="flex items-center justify-between text-sm font-semibold">
                        {crit[c.key]} <span className="tabular-nums text-brand">{c.score}</span>
                      </p>
                      <ProgressBar value={(c.score / 9) * 100} className="mt-2" label={crit[c.key]} />
                      <p className="mt-2 text-sm text-ink-soft">{c.comment}</p>
                    </div>
                  ))}
                </div>
                {fb.corrections.length > 0 && (
                  <section className="mt-6">
                    <h3 className="font-display font-semibold">{s.corrections}</h3>
                    <ul className="mt-2 space-y-2">
                      {fb.corrections.map((c, i) => (
                        <li key={i} className="rounded-2xl border border-line p-3 text-sm" data-testid="correction">
                          <p>
                            <span className="text-danger line-through decoration-danger/60">{c.original}</span> → <b className="text-success">{c.corrected}</b>
                          </p>
                          <p className="mt-1 text-ink-soft">{c.why}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {fb.vocabulary.length > 0 && (
                  <section className="mt-6">
                    <h3 className="font-display font-semibold">{s.vocabulary}</h3>
                    <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                      {fb.vocabulary.map((v, i) => (
                        <li key={i} className="rounded-2xl border border-line p-3 text-sm">
                          <p>
                            {v.basic} → <b className="text-brand">{v.better}</b>
                          </p>
                          <p className="mt-1 italic text-ink-soft">{v.example}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <section className="mt-6 rounded-2xl bg-brand/5 p-4">
                  <h3 className="flex items-center gap-2 font-display font-semibold">
                    <Sparkles className="size-4 text-brand" aria-hidden /> {s.improved}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed">{fb.improved}</p>
                  {voice && (
                    <button type="button" onClick={() => speakLines([{ text: fb.improved }], { rate: 0.95 })} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
                      <Volume2 className="size-4" aria-hidden /> {s.listen}
                    </button>
                  )}
                </section>
              </>
            )}
            <p className="mt-5 flex gap-2 text-xs text-ink-faint">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {s.disclaimer}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button onClick={again} icon={<RotateCcw className="size-4" aria-hidden />} data-testid="studio-again">
                {s.again}
              </Button>
              <LinkButton href="/speaking" variant="secondary">
                {s.allTasks}
              </LinkButton>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {(t.errors as Record<string, string>)[error] ?? t.errors.unknown}
          </p>
        )}
      </Card>

      {history.length > 0 && stage !== 'record' && (
        <section className="mt-6">
          <h2 className="font-display font-semibold">{s.myAttempts}</h2>
          <ul className="mt-2 space-y-2">
            {history.slice(0, 5).map((h) => (
              <li key={h.id} className="glass rounded-2xl border border-line px-4 py-3 text-sm" data-testid="attempt">
                <p className="flex items-center justify-between gap-2 text-xs text-ink-faint">
                  {tashkentDateTime(h.createdAt)} · {fmt(s.wordsN, { n: h.metrics.words })} · {fmt(s.wpmN, { n: h.metrics.wpm })}
                  {h.feedback && <Badge tone="brand">{h.feedback.band ?? h.feedback.cefr}</Badge>}
                </p>
                <p className="mt-1 line-clamp-2">{h.transcript}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
