import { describe, it, expect } from 'vitest';
import { L4Validator } from './validator.js';
import type { L4Document, BoundedContextDecl, OperationDecl } from './generated/ast.js';

type Accepted = { severity: string; message: string };

function acceptor() {
  const calls: Accepted[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const accept = (severity: string, message: string) => calls.push({ severity, message });
  return { accept: accept as any, calls };
}

function bc(
  name: string,
  opts: {
    owns?: string[];
    dependsOn?: Array<{ name?: string; refText?: string }>;
    inboundPorts?: string[];
    outboundPorts?: string[];
    decisions?: Array<{ id: string; rationale?: string }>;
  } = {},
): BoundedContextDecl {
  return {
    $type: 'BoundedContextDecl',
    name,
    owns:         (opts.owns ?? []).map(n => ({ ref: { name: n } })),
    dependsOn:    (opts.dependsOn ?? []).map(d => ({ ref: d.name ? { name: d.name } : undefined, $refText: d.refText ?? d.name ?? '' })),
    inboundPorts: (opts.inboundPorts ?? []).map(n => ({ $type: 'InboundPortDecl', name: n })),
    outboundPorts:(opts.outboundPorts ?? []).map(n => ({ $type: 'OutboundPortDecl', name: n })),
    decisions:    (opts.decisions ?? []).map(d => ({ id: d.id, rationale: d.rationale ?? '' })),
  } as unknown as BoundedContextDecl;
}

function docWith(...bcs: BoundedContextDecl[]): L4Document {
  return { boundedContexts: bcs } as unknown as L4Document;
}

const v = new L4Validator();

describe('L4Validator', () => {
  describe('checkUniqueBCNames', () => {
    it('accepts distinct bounded context names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueBCNames(docWith(bc('Billing'), bc('Shipping')), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate bounded context name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueBCNames(docWith(bc('Billing'), bc('Billing')), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkBCOwnsEntities', () => {
    it('accepts BC with owned entities', () => {
      const { accept, calls } = acceptor();
      v.checkBCOwnsEntities(bc('Billing', { owns: ['Invoice'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when BC owns nothing', () => {
      const { accept, calls } = acceptor();
      v.checkBCOwnsEntities(bc('Billing'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkNoSelfDependency', () => {
    it('accepts dependencies on other contexts', () => {
      const { accept, calls } = acceptor();
      v.checkNoSelfDependency(bc('A', { dependsOn: [{ name: 'B' }] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when a BC depends on itself', () => {
      const { accept, calls } = acceptor();
      v.checkNoSelfDependency(bc('A', { dependsOn: [{ name: 'A' }] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkUniquePortNames', () => {
    it('accepts distinct port names across inbound and outbound', () => {
      const { accept, calls } = acceptor();
      v.checkUniquePortNames(bc('A', { inboundPorts: ['portIn'], outboundPorts: ['portOut'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when inbound and outbound share a name', () => {
      const { accept, calls } = acceptor();
      v.checkUniquePortNames(bc('A', { inboundPorts: ['p1'], outboundPorts: ['p1'] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });

    it('errors on duplicate inbound port names', () => {
      const { accept, calls } = acceptor();
      v.checkUniquePortNames(bc('A', { inboundPorts: ['p1', 'p1'] }), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkBCHasInboundPort', () => {
    it('is silent when inbound ports exist', () => {
      const { accept, calls } = acceptor();
      v.checkBCHasInboundPort(bc('A', { inboundPorts: ['cmd'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('warns when no inbound ports', () => {
      const { accept, calls } = acceptor();
      v.checkBCHasInboundPort(bc('A'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('warning');
    });
  });

  describe('checkDecisionHasRationale', () => {
    it('accepts decisions with a rationale', () => {
      const { accept, calls } = acceptor();
      v.checkDecisionHasRationale(bc('A', { decisions: [{ id: 'D1', rationale: 'because' }] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when rationale is empty', () => {
      const { accept, calls } = acceptor();
      v.checkDecisionHasRationale(bc('A', { decisions: [{ id: 'D1', rationale: '   ' }] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });

    it('errors when rationale is absent', () => {
      const { accept, calls } = acceptor();
      v.checkDecisionHasRationale(bc('A', { decisions: [{ id: 'D1' }] }), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueDecisionIds', () => {
    it('accepts distinct decision IDs', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueDecisionIds(
        bc('A', { decisions: [{ id: 'D1', rationale: 'r' }, { id: 'D2', rationale: 'r' }] }),
        accept,
      );
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate decision ID', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueDecisionIds(
        bc('A', { decisions: [{ id: 'D1', rationale: 'r' }, { id: 'D1', rationale: 'r' }] }),
        accept,
      );
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkNoDuplicateDependencies', () => {
    it('accepts distinct dependencies', () => {
      const { accept, calls } = acceptor();
      v.checkNoDuplicateDependencies(bc('A', { dependsOn: [{ name: 'B' }, { name: 'C' }] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('warns on duplicate dependsOn reference', () => {
      const { accept, calls } = acceptor();
      v.checkNoDuplicateDependencies(bc('A', { dependsOn: [{ name: 'B' }, { name: 'B' }] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('warning');
    });
  });

  describe('checkUniqueOperationNames', () => {
    it('errors on sibling operations with the same name', () => {
      const { accept, calls } = acceptor();
      const ops: OperationDecl[] = [
        { name: 'placeOrder' } as unknown as OperationDecl,
        { name: 'placeOrder' } as unknown as OperationDecl,
      ];
      // wire up $container so the validator can find siblings
      const container = { operations: ops };
      ops.forEach(op => Object.assign(op, { $container: container }));
      v.checkUniqueOperationNames(ops[0], accept);
      expect(calls.some(c => c.severity === 'error')).toBe(true);
    });
  });
});
