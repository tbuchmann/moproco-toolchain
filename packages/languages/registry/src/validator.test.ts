import { describe, it, expect } from 'vitest';
import { RegistryValidator } from './validator.js';
import type { GlobalRegistry, BCRegistry } from './generated/ast.js';

type Accepted = { severity: string; message: string };

function acceptor() {
  const calls: Accepted[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const accept = (severity: string, message: string) => calls.push({ severity, message });
  return { accept: accept as any, calls };
}

function global(opts: {
  rendererTypeNames?: string[];
  sealedRuleKeys?: string[];
  bcDeclarationNames?: string[];
} = {}): GlobalRegistry {
  return {
    $type: 'GlobalRegistry',
    rendererTypes: opts.rendererTypeNames
      ? { types: opts.rendererTypeNames.map(n => ({ name: n })) }
      : undefined,
    sealedRules: opts.sealedRuleKeys
      ? { rules: opts.sealedRuleKeys.map(k => ({ key: k })) }
      : undefined,
    boundedContexts: opts.bcDeclarationNames
      ? { declarations: opts.bcDeclarationNames.map(n => ({ name: n })) }
      : undefined,
  } as unknown as GlobalRegistry;
}

function bcRegistry(opts: {
  renderers?: Array<{ name: string; type?: string }>;
  pipelines?: Array<{ name: string; steps?: unknown[] }>;
} = {}): BCRegistry {
  return {
    $type: 'BCRegistry',
    renderers: (opts.renderers ?? []).map(r => ({ name: r.name, type: r.type })),
    pipelines: (opts.pipelines ?? []).map(p => ({ name: p.name, steps: p.steps ?? [] })),
  } as unknown as BCRegistry;
}

const v = new RegistryValidator();

describe('RegistryValidator', () => {
  describe('checkUniqueRendererTypes', () => {
    it('accepts distinct renderer type names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRendererTypes(global({ rendererTypeNames: ['jest-bdd', 'pact'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate renderer type name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRendererTypes(global({ rendererTypeNames: ['jest-bdd', 'jest-bdd'] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });

    it('is silent when rendererTypes is absent', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRendererTypes(global(), accept);
      expect(calls).toHaveLength(0);
    });
  });

  describe('checkUniqueSealedRules', () => {
    it('accepts distinct sealed rule keys', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueSealedRules(global({ sealedRuleKeys: ['k1', 'k2'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate sealed rule key', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueSealedRules(global({ sealedRuleKeys: ['k1', 'k1'] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkUniqueBCDeclarationNames', () => {
    it('accepts distinct BC declaration names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueBCDeclarationNames(global({ bcDeclarationNames: ['Billing', 'Shipping'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate BC declaration name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueBCDeclarationNames(global({ bcDeclarationNames: ['Billing', 'Billing'] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkGlobalHasRendererTypes', () => {
    it('is silent when renderer types are declared', () => {
      const { accept, calls } = acceptor();
      v.checkGlobalHasRendererTypes(global({ rendererTypeNames: ['jest-bdd'] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('warns when no renderer types are declared', () => {
      const { accept, calls } = acceptor();
      v.checkGlobalHasRendererTypes(global(), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('warning');
    });

    it('warns when renderer types list is empty', () => {
      const { accept, calls } = acceptor();
      v.checkGlobalHasRendererTypes(global({ rendererTypeNames: [] }), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueRendererInstances', () => {
    it('accepts distinct renderer instance names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRendererInstances(bcRegistry({ renderers: [{ name: 'r1', type: 't' }, { name: 'r2', type: 't' }] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate renderer instance name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueRendererInstances(bcRegistry({ renderers: [{ name: 'r1', type: 't' }, { name: 'r1', type: 't' }] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkUniquePipelineNames', () => {
    it('errors on duplicate pipeline name', () => {
      const { accept, calls } = acceptor();
      v.checkUniquePipelineNames(bcRegistry({ pipelines: [{ name: 'p1', steps: ['s'] }, { name: 'p1', steps: ['s'] }] }), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkPipelineNotEmpty', () => {
    it('accepts pipeline with at least one step', () => {
      const { accept, calls } = acceptor();
      v.checkPipelineNotEmpty(bcRegistry({ pipelines: [{ name: 'p1', steps: ['s'] }] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when pipeline has no steps', () => {
      const { accept, calls } = acceptor();
      v.checkPipelineNotEmpty(bcRegistry({ pipelines: [{ name: 'p1', steps: [] }] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkRendererInstanceType', () => {
    it('accepts renderer with a type', () => {
      const { accept, calls } = acceptor();
      v.checkRendererInstanceType(bcRegistry({ renderers: [{ name: 'r1', type: 'jest-bdd' }] }), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when renderer type is missing', () => {
      const { accept, calls } = acceptor();
      v.checkRendererInstanceType(bcRegistry({ renderers: [{ name: 'r1' }] }), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });
});
