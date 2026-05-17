import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { TraceabilityRegister } from './model.js';

const EMPTY_REGISTER: TraceabilityRegister = {
  version:   '1',
  updatedAt: new Date().toISOString(),
  entries:   [],
};

export class JsonTraceabilityStore {
  constructor(private readonly path: string) {}

  async load(): Promise<TraceabilityRegister> {
    try {
      const raw = await readFile(this.path, 'utf-8');
      return JSON.parse(raw) as TraceabilityRegister;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { ...EMPTY_REGISTER };
      throw err;
    }
  }

  async save(register: TraceabilityRegister): Promise<void> {
    const dir = dirname(this.path);
    await mkdir(dir, { recursive: true });

    const tmp = `${this.path}.tmp`;
    await writeFile(tmp, JSON.stringify(register, null, 2), 'utf-8');
    await rename(tmp, this.path);
  }
}

export function defaultStorePath(projectRoot: string): string {
  return join(projectRoot, '.traceability', 'register.json');
}
