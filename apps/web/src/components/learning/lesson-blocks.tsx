'use client';

import { useState } from 'react';
import { AlertTriangle, Eye, EyeOff, Headphones, Lightbulb, Pause, Play, Snail, Volume2 } from 'lucide-react';
import type { I18nText, LessonBlock, Locale } from '@ea/shared';
import { useI18n } from '@/i18n/client';
import { fmt } from '@/i18n/format';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { parseScript, speakLines, stopSpeaking, useSpeechSupported } from './speech';

export const pick = (text: I18nText, locale: Locale) => text[locale] ?? text.en;

export function LessonBlockView({ block }: { block: LessonBlock }) {
  switch (block.type) {
    case 'intro':
      return <Intro text={block.text} />;
    case 'tip':
      return <Tip text={block.text} />;
    case 'vocab':
      return <Vocab words={block.words} />;
    case 'grammar':
      return <Grammar block={block} />;
    case 'reading':
      return <Reading title={block.title} text={block.text} />;
    case 'listening':
      return <Listening title={block.title} script={block.script} />;
    case 'speaking':
      return <Speaking prompts={block.prompts} model={block.model} />;
    case 'writing':
      return <Writing task={block.task} minWords={block.minWords} model={block.model} />;
    default:
      return null;
  }
}

function Intro({ text }: { text: I18nText }) {
  const { locale } = useI18n();
  return <p className="text-base leading-relaxed text-ink-soft">{pick(text, locale)}</p>;
}

function Tip({ text }: { text: I18nText }) {
  const { locale } = useI18n();
  return (
    <div className="flex gap-3 rounded-xl bg-brand/8 px-4 py-3 text-sm text-ink">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
      <p>{pick(text, locale)}</p>
    </div>
  );
}

function SpeakButton({ text, label }: { text: string; label: string }) {
  const supported = useSpeechSupported();
  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={() => speakLines([{ text }], { rate: 0.9 })}
      aria-label={`${label}: ${text}`}
      className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-surface-muted hover:text-brand"
    >
      <Volume2 className="size-4" aria-hidden />
    </button>
  );
}

function Vocab({ words }: { words: Extract<LessonBlock, { type: 'vocab' }>['words'] }) {
  const { t, locale } = useI18n();
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {words.map((w) => (
        <li key={w.en}>
          <Card className="h-full p-4 sm:p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-lg font-semibold text-ink">{w.en}</p>
                {w.ipa && <p className="text-xs text-ink-faint">{w.ipa}</p>}
              </div>
              <SpeakButton text={w.en} label={t.learning.player.pronounce} />
            </div>
            <p className="mt-2 text-sm font-medium text-brand-ink">{locale === 'ru' ? w.ru : locale === 'uz' ? w.uz : `${w.uz} · ${w.ru}`}</p>
            <p className="mt-1 text-sm italic text-ink-soft">{w.example}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function Grammar({ block }: { block: Extract<LessonBlock, { type: 'grammar' }> }) {
  const { t, locale } = useI18n();
  return (
    <Card>
      <h2 className="font-display text-xl font-semibold">{block.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{pick(block.explanation, locale)}</p>
      <div className="mt-4 overflow-hidden rounded-xl border border-line">
        <table className="w-full text-sm">
          <tbody className="divide-y divide-line">
            {block.rules.map((r) => (
              <tr key={r.form + r.example}>
                <th scope="row" className="w-2/5 bg-surface-muted px-3 py-2.5 text-left font-semibold text-ink">
                  {r.form}
                </th>
                <td className="px-3 py-2.5 text-ink-soft">{r.example}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!!block.mistakes?.length && (
        <div className="mt-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <AlertTriangle className="size-4 text-warning" aria-hidden /> {t.learning.player.mistakes}
          </h3>
          <ul className="mt-2 space-y-2">
            {block.mistakes.map((m) => (
              <li key={m.wrong} className="rounded-xl bg-surface-muted px-3 py-2.5 text-sm">
                <p>
                  <span className="text-danger line-through">{m.wrong}</span> → <span className="font-semibold text-success">{m.right}</span>
                </p>
                <p className="mt-1 text-xs text-ink-soft">{pick(m.why, locale)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function Reading({ title, text }: { title: string; text: string }) {
  return (
    <Card>
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink">
        {text.split(/\n{2,}/).map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </Card>
  );
}

function Listening({ title, script }: { title: string; script: string }) {
  const { t } = useI18n();
  const p = t.learning.player;
  const supported = useSpeechSupported();
  const [playing, setPlaying] = useState(false);
  const [showText, setShowText] = useState(!supported);
  const lines = parseScript(script);

  const play = (rate: number) => {
    setPlaying(true);
    speakLines(lines, { rate, onEnd: () => setPlaying(false) });
  };

  return (
    <Card>
      <div className="flex items-center gap-2">
        <Headphones className="size-5 text-brand" aria-hidden />
        <h2 className="font-display text-xl font-semibold">{title}</h2>
      </div>
      {supported ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {playing ? (
            <Button
              variant="secondary"
              icon={<Pause className="size-4" />}
              onClick={() => {
                stopSpeaking();
                setPlaying(false);
              }}
            >
              {p.stop}
            </Button>
          ) : (
            <>
              <Button icon={<Play className="size-4" />} onClick={() => play(0.95)}>
                {p.listen}
              </Button>
              <Button variant="secondary" icon={<Snail className="size-4" />} onClick={() => play(0.7)}>
                {p.slow}
              </Button>
            </>
          )}
          <Button variant="ghost" icon={showText ? <EyeOff className="size-4" /> : <Eye className="size-4" />} onClick={() => setShowText((v) => !v)}>
            {showText ? p.hideTranscript : p.showTranscript}
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-faint">{p.noSpeech}</p>
      )}
      {(showText || !supported) && (
        <div className="mt-4 space-y-1.5 rounded-xl bg-surface-muted px-4 py-3 text-sm">
          {lines.map((l, i) => (
            <p key={i}>
              {l.speaker && <span className="font-semibold text-ink">{l.speaker}: </span>}
              <span className="text-ink-soft">{l.text}</span>
            </p>
          ))}
        </div>
      )}
    </Card>
  );
}

function ModelAnswer({ model }: { model: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-4">
      <Button variant="ghost" size="sm" icon={open ? <EyeOff className="size-4" /> : <Eye className="size-4" />} onClick={() => setOpen((v) => !v)}>
        {open ? t.learning.player.hideModel : t.learning.player.showModel}
      </Button>
      {open && <p className="mt-2 whitespace-pre-line rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink-soft">{model}</p>}
    </div>
  );
}

function Speaking({ prompts, model }: { prompts: string[]; model: string }) {
  const { t } = useI18n();
  return (
    <Card>
      <ol className="list-decimal space-y-2 pl-5 text-[15px] text-ink">
        {prompts.map((p) => (
          <li key={p} className="pl-1">
            <span className="inline-flex items-center gap-1">
              {p} <SpeakButton text={p} label={t.learning.player.listen} />
            </span>
          </li>
        ))}
      </ol>
      <ModelAnswer model={model} />
    </Card>
  );
}

function Writing({ task, minWords, model }: { task: string; minWords: number; model: string }) {
  const { t } = useI18n();
  return (
    <Card>
      <p className="whitespace-pre-line text-[15px] text-ink">{task}</p>
      <p className="mt-2 text-xs text-ink-faint">{fmt(t.learning.player.minWords, { n: minWords })}</p>
      <ModelAnswer model={model} />
    </Card>
  );
}
