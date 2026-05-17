import { appendFile, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { ProviderName } from './errors.js';

export interface LLMCallLog {
  timestamp:  string;
  taskName:   string;
  provider:   ProviderName;
  model:      string;
  attempts:   number;
  tokensUsed: number;
  durationMs: number;
  success:    boolean;
  error?:     string;
}

const logDir  = join(homedir(), '.sdd');
const logFile = join(logDir, 'llm-calls.jsonl');

export async function appendCallLog(entry: LLMCallLog): Promise<void> {
  try {
    await mkdir(logDir, { recursive: true });
    await appendFile(logFile, JSON.stringify(entry) + '\n', 'utf-8');
  } catch {
    // Non-fatal: logging failure must never break the main flow
  }
}
