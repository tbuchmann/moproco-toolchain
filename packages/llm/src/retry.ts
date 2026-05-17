import AjvPkg from 'ajv';
import addFormatsPkg from 'ajv-formats';
import { TransformError } from '@sdd/core';
import { SchemaValidationError } from './errors.js';
import type { LLMRequest, LLMResponse, ProviderName } from './client.js';

// Ajv 8 ships CJS types under module:Node16 — construct and call via any to satisfy tsc.
/* eslint-disable @typescript-eslint/no-explicit-any */
const ajv = new (((AjvPkg as any).default ?? AjvPkg))({ strict: false });
((addFormatsPkg as any).default ?? addFormatsPkg)(ajv);
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface RetryOptions {
  maxRetries: number;
  backoffMs:  number;
}

export interface RawLLMOutput {
  text:         string;
  inputTokens:  number;
  outputTokens: number;
}

const DEFAULTS: RetryOptions = { maxRetries: 2, backoffMs: 200 };

export async function withRetry<T>(
  fn: (attempt: number) => Promise<RawLLMOutput>,
  request: LLMRequest,
  provider: ProviderName,
  model: string,
  opts: Partial<RetryOptions> = {}
): Promise<LLMResponse<T>> {
  const { maxRetries, backoffMs } = { ...DEFAULTS, ...opts };
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) await sleep(backoffMs * attempt);

    try {
      const raw = await fn(attempt);

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw.text);
      } catch (e) {
        lastError = new Error(`Invalid JSON: ${(e as Error).message}`);
        continue;
      }

      const validate = ajv.compile(request.targetSchema);
      if (!validate(parsed)) {
        lastError = new SchemaValidationError(
          ajv.errorsText(validate.errors),
          parsed,
          request.taskName
        );
        continue;
      }

      return {
        data:       parsed as T,
        rawText:    raw.text,
        tokensUsed: raw.inputTokens + raw.outputTokens,
        provider,
        model,
        attempts:   attempt + 1,
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw new TransformError(
    `LLM call for "${request.taskName}" failed after ${maxRetries + 1} attempts.`,
    { cause: lastError }
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
