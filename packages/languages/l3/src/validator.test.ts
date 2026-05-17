import { describe, it, expect } from 'vitest';
import { L3Validator } from './validator.js';
import type {
  L3Document, EntityDecl, ValueObjectDecl, AggregateDecl, EnumDecl, L3Declaration,
} from './generated/ast.js';

type Accepted = { severity: string; message: string };

function acceptor() {
  const calls: Accepted[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const accept = (severity: string, message: string) => calls.push({ severity, message });
  return { accept: accept as any, calls };
}

function entity(name: string, fields: string[] = [], invariants: string[] = []): EntityDecl {
  return {
    $type: 'EntityDecl',
    name,
    fields: fields.map(f => ({ name: f })),
    invariants: invariants.map(id => ({ id })),
  } as unknown as EntityDecl;
}

function valueObject(name: string, fields: string[] = [], invariants: string[] = []): ValueObjectDecl {
  return {
    $type: 'ValueObjectDecl',
    name,
    fields: fields.map(f => ({ name: f })),
    invariants: invariants.map(id => ({ id })),
  } as unknown as ValueObjectDecl;
}

function aggregate(name: string, rootName?: string, members: string[] = []): AggregateDecl {
  return {
    $type: 'AggregateDecl',
    name,
    root: rootName ? { ref: { name: rootName } } : undefined,
    members: members.map(m => ({ ref: { name: m } })),
  } as unknown as AggregateDecl;
}

function enumDecl(name: string, values: string[] = []): EnumDecl {
  return { $type: 'EnumDecl', name, values } as unknown as EnumDecl;
}

function doc(...decls: L3Declaration[]): L3Document {
  return { declarations: decls } as unknown as L3Document;
}

const v = new L3Validator();

describe('L3Validator', () => {
  describe('checkUniqueEntityNames', () => {
    it('accepts distinct entity names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEntityNames(doc(entity('Order'), entity('Customer')), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate entity name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEntityNames(doc(entity('Order'), entity('Order')), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
      expect(calls[0].message).toContain('Order');
    });
  });

  describe('checkUniqueValueObjectNames', () => {
    it('errors on duplicate value_object name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueValueObjectNames(doc(valueObject('Money'), valueObject('Money')), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueEnumNames', () => {
    it('errors on duplicate enum name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEnumNames(doc(enumDecl('Status'), enumDecl('Status')), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueAggregateNames', () => {
    it('errors on duplicate aggregate name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueAggregateNames(doc(aggregate('CartAgg'), aggregate('CartAgg')), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkEnumNotEmpty', () => {
    it('accepts enum with at least one value', () => {
      const { accept, calls } = acceptor();
      v.checkEnumNotEmpty(enumDecl('Status', ['Active']), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when enum has no values', () => {
      const { accept, calls } = acceptor();
      v.checkEnumNotEmpty(enumDecl('Status', []), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkAggregateHasRoot', () => {
    it('accepts aggregate with a root', () => {
      const { accept, calls } = acceptor();
      v.checkAggregateHasRoot(aggregate('A', 'Order'), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors when root is absent', () => {
      const { accept, calls } = acceptor();
      v.checkAggregateHasRoot(aggregate('A'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkUniqueEntityFields', () => {
    it('accepts distinct field names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEntityFields(entity('E', ['id', 'name']), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate field', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEntityFields(entity('E', ['id', 'id']), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueValueObjectFields', () => {
    it('errors on duplicate field in value object', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueValueObjectFields(valueObject('VO', ['amount', 'amount']), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueEntityInvariants', () => {
    it('errors on duplicate invariant id', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEntityInvariants(entity('E', [], ['INV-1', 'INV-1']), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueValueObjectInvariants', () => {
    it('errors on duplicate invariant id in value object', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueValueObjectInvariants(valueObject('VO', [], ['INV-1', 'INV-1']), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkAggregateRootInMembers', () => {
    it('warns when root is not in members list', () => {
      const { accept, calls } = acceptor();
      v.checkAggregateRootInMembers(aggregate('A', 'Order', ['Customer']), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('warning');
    });

    it('is silent when root appears in members', () => {
      const { accept, calls } = acceptor();
      v.checkAggregateRootInMembers(aggregate('A', 'Order', ['Order', 'Item']), accept);
      expect(calls).toHaveLength(0);
    });

    it('is silent when members list is empty', () => {
      const { accept, calls } = acceptor();
      v.checkAggregateRootInMembers(aggregate('A', 'Order', []), accept);
      expect(calls).toHaveLength(0);
    });
  });
});
