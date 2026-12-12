import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { env } from '../config/env.js';

export type AiTurn = { role: 'user' | 'assistant'; content: string };
export type AiResult<T> = { ok: true; value: T; inputTokens: number; outputTokens: number; model: string } | { ok: false; reason: 'refused' | 'failed' };

/** Opus 5.5 list price per million tokens, used only for the internal cost estimate. */
const PRICE_IN = 4;
const PRICE_OUT = 20;
export const costMicroUsd = (inTok: number, outTok: number) => Math.round(inTok * PRICE_IN + outTok * PRICE_OUT);

/**
 * The only place that talks to Claude. The key stays on the server; when it is missing
 * `available` is false and the features say so instead of pretending.
 */
@Injectable()
export class AiClient {
  private readonly log = new Logger('AiClient');
  private readonly client: Anthropic | null;
  readonly model: string;

  constructor() {
    const e = env();
    this.client = e.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: e.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 90_000 }) : null;
    this.model = e.AI_MODEL;
  }

  get available() {
    return !!this.client;
  }

  /** Common request settings: refusals fall back server-side to another model. */
  private base(system: string, effort: 'low' | 'medium') {
    return {
      model: this.model,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default' as const,
      // The system prompt is stable per agent, so it is cached.
      system: [{ type: 'text' as const, text: system, cache_control: { type: 'ephemeral' as const } }],
      output_config: { effort },
    };
  }

  async chat(system: string, turns: AiTurn[], effort: 'low' | 'medium' = 'low'): Promise<AiResult<string>> {
    if (!this.client) return { ok: false, reason: 'failed' };
    try {
      const r = await this.client.beta.messages.create({ ...this.base(system, effort), max_tokens: 4000, messages: turns });
      if (r.stop_reason === 'refusal') return { ok: false, reason: 'refused' };
      const text = r.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
        .map((b) => b.text)
        .join('\n')
        .trim();
      if (!text) return { ok: false, reason: 'failed' };
      return { ok: true, value: text, inputTokens: r.usage.input_tokens + (r.usage.cache_read_input_tokens ?? 0), outputTokens: r.usage.output_tokens, model: r.model };
    } catch (e) {
      this.log.warn(`chat failed: ${e instanceof Anthropic.APIError ? `${e.status} ${e.name}` : String(e)}`);
      return { ok: false, reason: 'failed' };
    }
  }

  async structured<S extends z.ZodType>(system: string, user: string, schema: S, effort: 'low' | 'medium' = 'medium'): Promise<AiResult<z.infer<S>>> {
    if (!this.client) return { ok: false, reason: 'failed' };
    try {
      const r = await this.client.beta.messages.parse({
        ...this.base(system, effort),
        max_tokens: 8000,
        messages: [{ role: 'user', content: user }],
        output_config: { effort, format: betaZodOutputFormat(schema) },
      });
      if (r.stop_reason === 'refusal') return { ok: false, reason: 'refused' };
      if (!r.parsed_output) return { ok: false, reason: 'failed' };
      return { ok: true, value: r.parsed_output as z.infer<S>, inputTokens: r.usage.input_tokens + (r.usage.cache_read_input_tokens ?? 0), outputTokens: r.usage.output_tokens, model: r.model };
    } catch (e) {
      this.log.warn(`structured failed: ${e instanceof Anthropic.APIError ? `${e.status} ${e.name}` : String(e)}`);
      return { ok: false, reason: 'failed' };
    }
  }
}
