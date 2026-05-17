import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryTraceabilityRegister } from './register.js';
import type { TraceEntry, TestResult } from './model.js';

function entry(overrides: Partial<TraceEntry> = {}): TraceEntry {
  return {
    testId:          'T1',
    requirementId:   'REQ-001',
    scenarioTitle:   'Sample scenario',
    scenarioTags:    [],
    boundedContext:  'billing',
    renderer:        'jest-bdd',
    generatedFile:   'billing.test.ts',
    generatedAt:     '2024-01-01T00:00:00Z',
    rendererVersion: '1.0.0',
    testType:        'acceptance-bdd',
    lossyFields:     [],
    invariantRefs:   [],
    portRef:         null,
    endpointRef:     null,
    result:          null,
    ...overrides,
  };
}

function result(status: TestResult['status'] = 'passing'): TestResult {
  return { status, runAt: '2024-02-01T00:00:00Z', duration: 10, errorMsg: null, runId: 'run1' };
}

describe('InMemoryTraceabilityRegister', () => {
  let reg: InMemoryTraceabilityRegister;
  beforeEach(() => { reg = new InMemoryTraceabilityRegister(); });

  describe('upsert / getAll', () => {
    it('stores an entry', () => {
      reg.upsert(entry());
      expect(reg.getAll()).toHaveLength(1);
    });

    it('overwrites an entry with the same testId', () => {
      reg.upsert(entry({ scenarioTitle: 'v1' }));
      reg.upsert(entry({ scenarioTitle: 'v2' }));
      expect(reg.getAll()).toHaveLength(1);
      expect(reg.getAll()[0].scenarioTitle).toBe('v2');
    });

    it('stores multiple distinct entries', () => {
      reg.upsert(entry({ testId: 'T1' }));
      reg.upsert(entry({ testId: 'T2' }));
      expect(reg.getAll()).toHaveLength(2);
    });
  });

  describe('recordResult', () => {
    it('attaches a result to an existing entry', () => {
      reg.upsert(entry());
      reg.recordResult('T1', result('passing'));
      expect(reg.getAll()[0].result?.status).toBe('passing');
    });

    it('is a no-op for an unknown testId', () => {
      reg.recordResult('GHOST', result());
      expect(reg.getAll()).toHaveLength(0);
    });

    it('preserves other entry fields when recording result', () => {
      reg.upsert(entry({ scenarioTitle: 'original' }));
      reg.recordResult('T1', result('failing'));
      expect(reg.getAll()[0].scenarioTitle).toBe('original');
    });
  });

  describe('impactOf / testsFor', () => {
    it('returns entries matching a requirementId', () => {
      reg.upsert(entry({ testId: 'T1', requirementId: 'REQ-001' }));
      reg.upsert(entry({ testId: 'T2', requirementId: 'REQ-002' }));
      reg.upsert(entry({ testId: 'T3', requirementId: 'REQ-001' }));
      expect(reg.impactOf('REQ-001').map(e => e.testId).sort()).toEqual(['T1', 'T3']);
    });

    it('returns empty array for unknown requirement', () => {
      expect(reg.impactOf('UNKNOWN')).toEqual([]);
    });

    it('testsFor is an alias for impactOf', () => {
      reg.upsert(entry());
      expect(reg.testsFor('REQ-001')).toEqual(reg.impactOf('REQ-001'));
    });
  });

  describe('uncoveredRequirements', () => {
    it('returns requirement IDs that have no trace entry', () => {
      reg.upsert(entry({ testId: 'T1', requirementId: 'REQ-001' }));
      const uncovered = reg.uncoveredRequirements(['REQ-001', 'REQ-002', 'REQ-003']);
      expect(uncovered).toEqual(['REQ-002', 'REQ-003']);
    });

    it('returns all IDs when register is empty', () => {
      expect(reg.uncoveredRequirements(['A', 'B'])).toEqual(['A', 'B']);
    });

    it('returns empty array when all are covered', () => {
      reg.upsert(entry({ testId: 'T1', requirementId: 'REQ-001' }));
      expect(reg.uncoveredRequirements(['REQ-001'])).toEqual([]);
    });
  });

  describe('staleEntries', () => {
    it('returns entries whose generatedAt is before the spec mtime', () => {
      reg.upsert(entry({ testId: 'T1', requirementId: 'REQ-001', generatedAt: '2024-01-01T00:00:00Z' }));
      reg.upsert(entry({ testId: 'T2', requirementId: 'REQ-002', generatedAt: '2024-06-01T00:00:00Z' }));
      const mtimes = new Map([
        ['REQ-001', new Date('2024-03-01T00:00:00Z')],
        ['REQ-002', new Date('2024-03-01T00:00:00Z')],
      ]);
      expect(reg.staleEntries(mtimes).map(e => e.testId)).toEqual(['T1']);
    });

    it('ignores entries whose requirementId is not in the map', () => {
      reg.upsert(entry({ testId: 'T1', requirementId: 'REQ-001', generatedAt: '2024-01-01T00:00:00Z' }));
      expect(reg.staleEntries(new Map())).toEqual([]);
    });
  });

  describe('coverageMatrix', () => {
    it('summarises requirements correctly', () => {
      reg.upsert(entry({ testId: 'T1', requirementId: 'REQ-001', result: result('passing') }));
      reg.upsert(entry({ testId: 'T2', requirementId: 'REQ-001', result: result('failing') }));
      reg.upsert(entry({ testId: 'T3', requirementId: 'REQ-002', result: result('passing') }));

      const m = reg.coverageMatrix();
      expect(m.summary.total).toBe(2);
      expect(m.summary.covered).toBe(2);
      expect(m.summary.passing).toBe(1);  // only REQ-002 is all-passing
      expect(m.summary.failing).toBe(1);  // REQ-001 has a failing test
    });

    it('returns empty matrix when register is empty', () => {
      const m = reg.coverageMatrix();
      expect(m.requirements).toHaveLength(0);
      expect(m.summary.total).toBe(0);
    });

    it('uses "unknown" status when no result recorded', () => {
      reg.upsert(entry({ testId: 'T1', requirementId: 'REQ-001' }));
      const m = reg.coverageMatrix();
      expect(m.requirements[0].tests[0].status).toBe('unknown');
    });
  });
});
