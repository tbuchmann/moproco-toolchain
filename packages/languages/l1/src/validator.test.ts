import { describe, it, expect } from 'vitest';
import { L1Validator } from './validator.js';
import type { L1Document, ActorDecl, ContextDecl } from './generated/ast.js';

type Accepted = { severity: string; message: string };

function acceptor() {
  const calls: Accepted[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const accept = (severity: string, message: string) => calls.push({ severity, message });
  return { accept: accept as any, calls };
}

function actor(name: string, goal = '"some goal"'): ActorDecl {
  return { $type: 'ActorDecl', name, goal } as unknown as ActorDecl;
}

function doc(actors: ActorDecl[], glossaryTerms?: string[]): L1Document {
  return {
    actors,
    glossary: glossaryTerms
      ? { terms: glossaryTerms.map(n => ({ $type: 'TermDecl', name: n })) }
      : undefined,
  } as unknown as L1Document;
}

const v = new L1Validator();

describe('L1Validator', () => {
  describe('checkUniqueActorIds', () => {
    it('accepts distinct actor names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueActorIds(doc([actor('Alice'), actor('Bob')]), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on case-insensitive duplicate', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueActorIds(doc([actor('Alice'), actor('alice')]), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
      expect(calls[0].message).toContain('alice');
    });

    it('accepts empty actors list', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueActorIds(doc([]), accept);
      expect(calls).toHaveLength(0);
    });
  });

  describe('checkActorHasGoal', () => {
    it('accepts a non-empty goal', () => {
      const { accept, calls } = acceptor();
      v.checkActorHasGoal(actor('A', '"to do things"'), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when goal is empty string', () => {
      const { accept, calls } = acceptor();
      v.checkActorHasGoal(actor('A', '""'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });

    it('errors when goal is missing', () => {
      const { accept, calls } = acceptor();
      // Build directly — passing undefined through actor() triggers the default param
      const noGoal = { $type: 'ActorDecl', name: 'A' } as unknown as ActorDecl;
      v.checkActorHasGoal(noGoal, accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueGlossaryTerms', () => {
    it('accepts distinct terms', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueGlossaryTerms(doc([], ['Alpha', 'Beta']), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate term (case-insensitive)', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueGlossaryTerms(doc([], ['Alpha', 'alpha']), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });

    it('is a no-op when glossary is absent', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueGlossaryTerms(doc([]), accept);
      expect(calls).toHaveLength(0);
    });
  });

  describe('checkVersionFormat', () => {
    function ctx(version?: string): ContextDecl {
      return { $type: 'ContextDecl', version } as unknown as ContextDecl;
    }

    it('accepts a valid MAJOR.MINOR version', () => {
      const { accept, calls } = acceptor();
      v.checkVersionFormat(ctx('"1.0"'), accept);
      expect(calls).toHaveLength(0);
    });

    it('warns when version is missing', () => {
      const { accept, calls } = acceptor();
      v.checkVersionFormat(ctx(undefined), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('warning');
    });

    it('warns on non-MAJOR.MINOR format', () => {
      const { accept, calls } = acceptor();
      v.checkVersionFormat(ctx('"v1.0.0"'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('warning');
    });
  });
});
