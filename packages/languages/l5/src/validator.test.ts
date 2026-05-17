import { describe, it, expect } from 'vitest';
import { L5Validator } from './validator.js';
import type {
  L5Document, APIDecl, StateMachineDecl, SchemaDecl, EndpointDecl, L5Declaration,
} from './generated/ast.js';

type Accepted = { severity: string; message: string };

function acceptor() {
  const calls: Accepted[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const accept = (severity: string, message: string) => calls.push({ severity, message });
  return { accept: accept as any, calls };
}

function endpoint(method: string, path: string): EndpointDecl {
  return { $type: 'EndpointDecl', method, path } as unknown as EndpointDecl;
}

function api(name: string, endpoints: EndpointDecl[] = []): APIDecl {
  return { $type: 'APIDecl', name, endpoints } as unknown as APIDecl;
}

function stateMachine(name: string, transitions: Array<{ from: string; event: string }> = []): StateMachineDecl {
  return { $type: 'StateMachineDecl', name, transitions } as unknown as StateMachineDecl;
}

function schema(name: string): SchemaDecl {
  return { $type: 'SchemaDecl', name } as unknown as SchemaDecl;
}

function doc(...decls: L5Declaration[]): L5Document {
  return { declarations: decls } as unknown as L5Document;
}

const v = new L5Validator();

describe('L5Validator', () => {
  describe('checkUniqueAPINames', () => {
    it('accepts distinct API names', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueAPINames(doc(api('OrderAPI'), api('CustomerAPI')), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate API name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueAPINames(doc(api('OrderAPI'), api('OrderAPI')), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkUniqueStateMachineNames', () => {
    it('errors on duplicate state machine name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueStateMachineNames(doc(stateMachine('OrderSM'), stateMachine('OrderSM')), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueSchemaNames', () => {
    it('errors on duplicate schema name', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueSchemaNames(doc(schema('OrderDTO'), schema('OrderDTO')), accept);
      expect(calls).toHaveLength(1);
    });
  });

  describe('checkUniqueEndpoints', () => {
    it('accepts distinct (method, path) pairs', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEndpoints(api('A', [endpoint('GET', '/orders'), endpoint('POST', '/orders')]), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate (method, path)', () => {
      const { accept, calls } = acceptor();
      v.checkUniqueEndpoints(api('A', [endpoint('GET', '/orders'), endpoint('GET', '/orders')]), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkEndpointMethod', () => {
    it('accepts valid HTTP methods', () => {
      for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
        const { accept, calls } = acceptor();
        v.checkEndpointMethod(endpoint(method, '/x'), accept);
        expect(calls).toHaveLength(0);
      }
    });

    it('errors on an invalid HTTP method', () => {
      const { accept, calls } = acceptor();
      v.checkEndpointMethod(endpoint('CONNECT', '/x'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkEndpointPath', () => {
    it('accepts paths starting with /', () => {
      const { accept, calls } = acceptor();
      v.checkEndpointPath(endpoint('GET', '/orders/123'), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on a path not starting with /', () => {
      const { accept, calls } = acceptor();
      v.checkEndpointPath(endpoint('GET', 'orders'), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkStateMachineNotEmpty', () => {
    it('accepts state machine with transitions', () => {
      const { accept, calls } = acceptor();
      v.checkStateMachineNotEmpty(stateMachine('SM', [{ from: 'idle', event: 'start' }]), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on empty state machine', () => {
      const { accept, calls } = acceptor();
      v.checkStateMachineNotEmpty(stateMachine('SM', []), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkNoDuplicateTransitions', () => {
    it('accepts distinct (from, event) pairs', () => {
      const { accept, calls } = acceptor();
      v.checkNoDuplicateTransitions(stateMachine('SM', [
        { from: 'idle', event: 'start' },
        { from: 'idle', event: 'cancel' },
        { from: 'running', event: 'stop' },
      ]), accept);
      expect(calls).toHaveLength(0);
    });

    it('errors on duplicate (from, event)', () => {
      const { accept, calls } = acceptor();
      v.checkNoDuplicateTransitions(stateMachine('SM', [
        { from: 'idle', event: 'start' },
        { from: 'idle', event: 'start' },
      ]), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('error');
    });
  });

  describe('checkAPIHasEndpoints', () => {
    it('is silent when API has endpoints', () => {
      const { accept, calls } = acceptor();
      v.checkAPIHasEndpoints(api('A', [endpoint('GET', '/x')]), accept);
      expect(calls).toHaveLength(0);
    });

    it('warns when API has no endpoints', () => {
      const { accept, calls } = acceptor();
      v.checkAPIHasEndpoints(api('A', []), accept);
      expect(calls).toHaveLength(1);
      expect(calls[0].severity).toBe('warning');
    });
  });
});
