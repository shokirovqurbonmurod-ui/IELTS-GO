'use client';

import { useSyncExternalStore } from 'react';

const noop = () => () => {};

/** True only in browsers that can read text aloud (false during SSR, so no hydration mismatch). */
export function useSpeechSupported() {
  return useSyncExternalStore(
    noop,
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
    () => false,
  );
}

/** True in browsers that can turn speech into text (Chrome, Edge, Safari). */
export function useRecognitionSupported() {
  return useSyncExternalStore(
    noop,
    () => typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window),
    () => false,
  );
}

function englishVoices() {
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
}

/** Speaks one or more lines; each speaker gets its own voice when the browser has several. */
export function speakLines(
  lines: { speaker?: string; text: string }[],
  { rate = 1, onEnd, onLine }: { rate?: number; onEnd?: () => void; onLine?: (index: number) => void } = {},
) {
  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = englishVoices();
  const speakers = [...new Set(lines.map((l) => l.speaker ?? ''))];
  lines.forEach((line, i) => {
    const u = new SpeechSynthesisUtterance(line.text);
    u.lang = 'en-GB';
    u.rate = rate;
    if (voices.length) u.voice = voices[speakers.indexOf(line.speaker ?? '') % voices.length] ?? null;
    if (onLine) u.onstart = () => onLine(i);
    if (i === lines.length - 1 && onEnd) {
      u.onend = onEnd;
      u.onerror = onEnd;
    }
    synth.speak(u);
  });
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

/** "Anna: Hello!" → { speaker: 'Anna', text: 'Hello!' } */
export function parseScript(script: string) {
  return script
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^([A-Z][\w .'-]{0,30}):\s*(.+)$/.exec(l);
      return m ? { speaker: m[1]!, text: m[2]! } : { text: l };
    });
}
