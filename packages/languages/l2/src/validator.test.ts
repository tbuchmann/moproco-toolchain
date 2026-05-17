import { describe, it, expect } from 'vitest';
import { L2Validator } from './validator.js';
import type {
  L2Document, ScenarioDecl, OutcomesDecl, TimingOutcome, QualityAttributeDecl,
} from './generated/ast.js';

type Accepted = { severity: string; message: string };

function acceptor() {
  const calls: Accepted[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const accept = (severity: string, message: string) => calls.push({ severity, message });
  return { accept: accept as any, calls };
}

function doc(
  requirements: Array<{ id: string; quality?: string[] }>,
  qualityAttributes: Array<{ id: string }> = [],
): L2Document {
  return {
    requirements: requirements.map(r => ({ id: r.id, quality: r.quality ?? [] })),
    qualityAttributes: qualityAttributes.map(qa => ({ id: qa.id })),
  } as unknown as L2Document;
}

function scenario(opts: { context?: unknown; action?: unknown; outcomes?: unknown }): ScenarioDecl {
  return opts as unknown as ScenarioDecl;
}

function outcomes(opts: {
  state?: unknown; timing?: unknown; error?: unknown; sideEffects?: unknown;
}): OutcomesDecl {
  return opts as unknown as OutcomesDecl;
}

function timing(within: string): TimingOutcome {
  return { within } as unknown as TimingOutcome;
}

function qa(opts: { id: string; measurable?: boolean; threshold?: string }): QualityAttributeDecl {
  return opts as unknown as QualityAttributeDecl;
}

const v = new L2Validator();

describe('L2Validator', () => {
  describe('checkUniqueRequirementIds', () => {
    it('accepts distinct requirement IDs', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRequirementIds(doc([{ id: 'REQ-001' }, { id: 'REQ-002' }]), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate requirement ID', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRequirementIds(doc([{ id: 'REQ-001' }, { id: 'REQ-001' }]), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
      expect(calls[0].message).toContain('REQ-001');
    });

    it('accepts empty requirements list', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRequirementIds(doc([]), accept);
      expect(calls).toHaveLength(0);
    });
  });

  describe('checkQualityRefs', () => {
    it('accepts refs that match declared quality attributes', () => {
      const { accept, calls } = acceptor();
      v.checkQualityRefs(
        doc([{ id: 'REQ-001', quality: ['QA-perf'] }], [{ id: 'QA-perf' }]),
        accept,
      );
      expect(calls).toHaveLength(0);
    });

    it('errors on unknown quality attribute reference', () => {
      const { accept, calls } = acceptor();
      v.checkQualityRefs(
        doc([{ id: 'REQ-001', quality: ['QA-missing'] }], [{ id: 'QA-perf' }]),
        accept,
      );
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
      expect(calls[0].message).toContain('QA-missing');
    });

    it('is silent when requirements reference no quality attributes', () => {
      const { accept, calls } = acceptor();
      v.checkQualityRefs(doc([{ id: 'REQ-001' }], []), accept);
      expect(calls).toHaveLength(0);
    });
  });

  describe('checkScenarioStructure', () => {
    it('accepts a complete scenario', () => {
      const { accept, calls } = acceptor();
      v.checkScenarioStructure(scenario({ context: 'c', action: 'a', outcomes: 'o' }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when context is missing', () => {
      const { accept, calls } = acceptor();
      v.checkScenarioStructure(scenario({ action: 'a', outcomes: 'o' }), accept);
      expect(calls.some(c => c.message.includes('context'))).toBe(true);
    });

    it('errors when action is missing', () => {
      const { accept, calls } = acceptor();
      v.checkScenarioStructure(scenario({ context: 'c', outcomes: 'o' }), accept);
      expect(calls.some(c => c.message.includes('action'))).toBe(true);
    });

    it('errors when outcomes is missing', () => {
      const { accept, calls } = acceptor();
      v.checkScenarioStructure(scenario({ context: 'c', action: 'a' }), accept);
      expect(calls.some(c => c.message.includes('outcomes'))).toBe(true);
    });

    it('reports all three errors when everything is missing', () => {
      const { accept, calls } = acceptor();
      v.checkScenarioStructure(scenario({}), accept);
      expect(calls).toHaveLength(3);
    });
  });

  describe('checkOutcomesNotEmpty', () => {
    it('accepts outcomes with a state clause', () => {
      const { accept, calls } = acceptor();
      v.checkOutcomesNotEmpty(outcomes({ state: 'saved' }), accept);
      expect(calls).toHaveLength(0);
    });

    it('accepts outcomes with a timing clause', () => {
      const { accept, calls } = acceptor();
      v.checkOutcomesNotEmpty(outcomes({ timing: { within: '200ms' } }), accept);
      expect(calls).toHaveLength(0);
    });

    it('accepts outcomes with an error clause', () => {
      const { accept, calls } = acceptor();
      v.checkOutcomesNotEmpty(outcomes({ error: '400' }), accept);
      expect(calls).toHaveLength(0);
    });

    it('accepts outcomes with sideEffects', () => {
      const { accept, calls } = acceptor();
      v.checkOutcomesNotEmpty(outcomes({ sideEffects: ['email sent'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when outcomes block is completely empty', () => {
      const { accept, calls } = acceptor();
      v.checkOutcomesNotEmpty(outcomes({}), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkTimingPositive', () => {
    it('accepts positive durations in all units', () => {
      for (const within of ['1ms', '5s', '2m', '1h']) {
        const { accept, calls } = acceptor();
        v.checkTimingPositive(timing(within), accept);
        expect(calls).toHaveLength(0);
      }
    });

    it('errors on zero duration', () => {
      const { accept, calls } = acceptor();
      v.checkTimingPositive(timing('0ms'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });

    it('is silent on an unparseable duration string', () => {
      const { accept, calls } = acceptor();
      v.checkTimingPositive(timing('fast'), accept);
      expect(calls).toHaveLength(0);
    });
  });

  describe('checkMeasurableHasThreshold', () => {
    it('accepts a measurable QA with a threshold', () => {
      const { accept, calls } = acceptor();
      v.checkMeasurableHasThreshold(qa({ id: 'QA-perf', measurable: true, threshold: '200ms' }), accept);
      expect(calls).toHaveLength(0);
    });

    it('accepts a non-measurable QA without a threshold', () => {
      const { accept, calls } = acceptor();
      v.checkMeasurableHasThreshold(qa({ id: 'QA-usability', measurable: false }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when measurable is true but threshold is absent', () => {
      const { accept, calls } = acceptor();
      v.checkMeasurableHasThreshold(qa({ id: 'QA-perf', measurable: true }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });
});
