import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import yaml from 'js-yaml';

export interface SddRc {
  llm?: {
    provider?: string;
    model?:    string;
    anthropic?: { apiKey?: string };
    openai?:    { apiKey?: string; baseUrl?: string };
    ollama?:    { baseUrl?: string };
    maxTokens?:  number;
    temperature?: number;
    maxRetries?: number;
    timeout?:    number;
  };
}

export async function readSddRc(projectRoot: string): Promise<SddRc> {
  const path = join(projectRoot, '.sddrc');
  try {
    const raw = await readFile(path, 'utf-8');
    return (yaml.load(raw) ?? {}) as SddRc;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw err;
  }
}
