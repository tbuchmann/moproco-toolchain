import { describe, it, expect, vi } from 'vitest';
import { withRetry } from './retry.js';
import { TransformError } from '@sdd/core';

const schema = {
  type: 'object',
  properties: { v: { type: 'number' } },
  required: ['v'],
} as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const req: any = { targetSchema: schema, taskName: 'test-task' };

function rawOk(obj: unknown) {
  return { text: JSON.stringify(obj), inputTokens: 10, outputTokens: 5 };
}

describe('withRetry', () => {
  it('returns data on the first attempt', async () => {
    const fn = vi.fn().mockResolvedValue(rawOk({ v: 42 }));
    const res = await withRetry<{ v: number }>(fn, req, 'anthropic', 'claude-3', { maxRetries: 1, backoffMs: 0 });
    expect(res.data).toEqual({ v: 42 });
    expect(res.attempts).toBe(1);
    expect(res.provider).toBe('anthropic');
    expect(res.model).toBe('claude-3');
    expect(res.tokensUsed).toBe(15);
    expect(fn).toHaveBeenCalledOnce();
  });

  it('retries after invalid JSON and succeeds', async () => {
    const fn = vi.fn()
      .mockResolvedValueOnce({ text: 'not-json', inputTokens: 1, outputTokens: 1 })
      .mockResolvedValueOnce(rawOk({ v: 1 }));
    const res = await withRetry<{ v: number }>(fn, req, 'openai', 'm', { maxRetries: 1, backoffMs: 0 });
    expect(res.data).toEqual({ v: 1 });
    expect(res.attempts).toBe(2);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('retries after schema validation failure and succeeds', async () => {
    const fn = vi.fn()
      .mockResolvedValueOnce(rawOk({ wrong: 'field' }))
      .mockResolvedValueOnce(rawOk({ v: 7 }));
    const res = await withRetry<{ v: number }>(fn, req, 'ollama', 'm', { maxRetries: 1, backoffMs: 0 });
    expect(res.data).toEqual({ v: 7 });
    expect(res.attempts).toBe(2);
  });

  it('retries after a thrown error and succeeds', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce(rawOk({ v: 99 }));
    const res = await withRetry<{ v: number }>(fn, req, 'anthropic', 'm', { maxRetries: 1, backoffMs: 0 });
    expect(res.data).toEqual({ v: 99 });
    expect(res.attempts).toBe(2);
  });

  it('throws TransformError after all retries are exhausted', async () => {
    const fn = vi.fn().mockResolvedValue({ text: 'bad', inputTokens: 1, outputTokens: 1 });
    await expect(
      withRetry(fn, req, 'anthropic', 'm', { maxRetries: 2, backoffMs: 0 }),
    ).rejects.toThrow(TransformError);
    // attempt 0, 1, 2 → 3 total calls
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('passes the attempt index to fn', async () => {
    const attempts: number[] = [];
    const fn = vi.fn().mockImplementation((attempt: number) => {
      attempts.push(attempt);
      return Promise.resolve(attempt === 1 ? rawOk({ v: 0 }) : { text: 'x', inputTokens: 0, outputTokens: 0 });
    });
    await withRetry<{ v: number }>(fn, req, 'anthropic', 'm', { maxRetries: 2, backoffMs: 0 });
    expect(attempts).toEqual([0, 1]);
  });
});
