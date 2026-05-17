import type {
  TraceEntry, TestResult, CoverageMatrix, RequirementCoverage,
} from './model.js';

export interface TraceabilityRegisterAPI {
  upsert(entry: TraceEntry): void;
  recordResult(testId: string, result: TestResult): void;
  impactOf(requirementId: string): TraceEntry[];
  uncoveredRequirements(requirementIds: string[]): string[];
  testsFor(requirementId: string): TraceEntry[];
  staleEntries(specLastModified: Map<string, Date>): TraceEntry[];
  coverageMatrix(): CoverageMatrix;
}

export class InMemoryTraceabilityRegister implements TraceabilityRegisterAPI {
  private entries = new Map<string, TraceEntry>();

  upsert(entry: TraceEntry): void {
    this.entries.set(entry.testId, entry);
  }

  recordResult(testId: string, result: TestResult): void {
    const entry = this.entries.get(testId);
    if (entry) this.entries.set(testId, { ...entry, result });
  }

  impactOf(requirementId: string): TraceEntry[] {
    return [...this.entries.values()].filter(e => e.requirementId === requirementId);
  }

  uncoveredRequirements(requirementIds: string[]): string[] {
    const covered = new Set([...this.entries.values()].map(e => e.requirementId));
    return requirementIds.filter(id => !covered.has(id));
  }

  testsFor(requirementId: string): TraceEntry[] {
    return this.impactOf(requirementId);
  }

  staleEntries(specLastModified: Map<string, Date>): TraceEntry[] {
    return [...this.entries.values()].filter(entry => {
      const specMtime = specLastModified.get(entry.requirementId);
      if (!specMtime) return false;
      return new Date(entry.generatedAt) < specMtime;
    });
  }

  coverageMatrix(): CoverageMatrix {
    const byReq = new Map<string, TraceEntry[]>();
    for (const entry of this.entries.values()) {
      const list = byReq.get(entry.requirementId) ?? [];
      list.push(entry);
      byReq.set(entry.requirementId, list);
    }

    const requirements: RequirementCoverage[] = [...byReq.entries()].map(([reqId, tests]) => {
      const allPassing = tests.every(t => t.result?.status === 'passing');
      return {
        requirementId: reqId,
        tests: tests.map(t => ({
          testId: t.testId,
          type:   t.testType,
          status: t.result?.status ?? 'unknown',
        })),
        covered:    true,
        allPassing,
      };
    });

    const passing = requirements.filter(r => r.allPassing).length;
    const failing = requirements.filter(r => r.covered && !r.allPassing).length;

    return {
      requirements,
      summary: {
        total:   requirements.length,
        covered: requirements.filter(r => r.covered).length,
        passing,
        failing,
      },
    };
  }

  getAll(): TraceEntry[] {
    return [...this.entries.values()];
  }
}
