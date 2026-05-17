import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type {
  L5AstType, L5Document, APIDecl, StateMachineDecl, EndpointDecl,
  L5Declaration,
} from './generated/ast.js';

function apis(doc: L5Document): APIDecl[] {
  return (doc.declarations as L5Declaration[]).filter(
    (d): d is APIDecl => d.$type === 'APIDecl',
  );
}
function stateMachines(doc: L5Document): StateMachineDecl[] {
  return (doc.declarations as L5Declaration[]).filter(
    (d): d is StateMachineDecl => d.$type === 'StateMachineDecl',
  );
}
function schemas(doc: L5Document): import('./generated/ast.js').SchemaDecl[] {
  return (doc.declarations as L5Declaration[]).filter(
    (d): d is import('./generated/ast.js').SchemaDecl => d.$type === 'SchemaDecl',
  );
}

export class L5Validator {

  // [L5-VAL-01] Unique API names within document
  checkUniqueAPINames(doc: L5Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const api of apis(doc)) {
      if (seen.has(api.name)) {
        accept('error', `Duplicate api name: ${api.name}`, {
          node: api, property: 'name', code: 'L5-VAL-01',
        });
      }
      seen.add(api.name);
    }
  }

  // [L5-VAL-02] Unique state machine names within document
  checkUniqueStateMachineNames(doc: L5Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const sm of stateMachines(doc)) {
      if (seen.has(sm.name)) {
        accept('error', `Duplicate state_machine name: ${sm.name}`, {
          node: sm, property: 'name', code: 'L5-VAL-02',
        });
      }
      seen.add(sm.name);
    }
  }

  // [L5-VAL-03] Unique schema names within document
  checkUniqueSchemaNames(doc: L5Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const schema of schemas(doc)) {
      if (seen.has(schema.name)) {
        accept('error', `Duplicate schema name: ${schema.name}`, {
          node: schema, property: 'name', code: 'L5-VAL-03',
        });
      }
      seen.add(schema.name);
    }
  }

  // [L5-VAL-04] No duplicate (method, path) pairs within an API
  checkUniqueEndpoints(api: APIDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const ep of api.endpoints) {
      const key = `${ep.method} ${ep.path}`;
      if (seen.has(key)) {
        accept('error', `Duplicate endpoint: ${key}`, {
          node: ep, property: 'method', code: 'L5-VAL-04',
        });
      }
      seen.add(key);
    }
  }

  // [L5-VAL-05] Endpoint HTTP method must be a valid verb (enforced by grammar; extra safety)
  checkEndpointMethod(ep: EndpointDecl, accept: ValidationAcceptor): void {
    const valid = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
    if (ep.method && !valid.has(ep.method)) {
      accept('error', `Invalid HTTP method: ${ep.method}`, {
        node: ep, property: 'method', code: 'L5-VAL-05',
      });
    }
  }

  // [L5-VAL-06] Endpoint path must start with /
  checkEndpointPath(ep: EndpointDecl, accept: ValidationAcceptor): void {
    if (ep.path && !ep.path.startsWith('/')) {
      accept('error', `Endpoint path must start with '/': ${ep.path}`, {
        node: ep, property: 'path', code: 'L5-VAL-06',
      });
    }
  }

  // [L5-VAL-07] State machine must have at least one transition
  checkStateMachineNotEmpty(sm: StateMachineDecl, accept: ValidationAcceptor): void {
    if (!sm.transitions || sm.transitions.length === 0) {
      accept('error', 'state_machine must declare at least one transition', {
        node: sm, code: 'L5-VAL-07',
      });
    }
  }

  // [L5-VAL-08] No duplicate (from, event) pairs within a state machine
  checkNoDuplicateTransitions(sm: StateMachineDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const t of sm.transitions ?? []) {
      const key = `${t.from}::${t.event}`;
      if (seen.has(key)) {
        accept('error', `Duplicate transition: from '${t.from}' on '${t.event}'`, {
          node: t, property: 'from', code: 'L5-VAL-08',
        });
      }
      seen.add(key);
    }
  }

  // [L5-VAL-09] API must declare at least one endpoint
  checkAPIHasEndpoints(api: APIDecl, accept: ValidationAcceptor): void {
    if (!api.endpoints || api.endpoints.length === 0) {
      accept('warning', `API '${api.name}' declares no endpoints`, {
        node: api, code: 'L5-VAL-09',
      });
    }
  }
}

export const L5ValidationChecks: ValidationChecks<L5AstType> = {
  L5Document:       [
    (n, a) => new L5Validator().checkUniqueAPINames(n, a),
    (n, a) => new L5Validator().checkUniqueStateMachineNames(n, a),
    (n, a) => new L5Validator().checkUniqueSchemaNames(n, a),
  ],
  APIDecl:          [
    (n, a) => new L5Validator().checkUniqueEndpoints(n, a),
    (n, a) => new L5Validator().checkAPIHasEndpoints(n, a),
  ],
  EndpointDecl:     [
    (n, a) => new L5Validator().checkEndpointMethod(n, a),
    (n, a) => new L5Validator().checkEndpointPath(n, a),
  ],
  StateMachineDecl: [
    (n, a) => new L5Validator().checkStateMachineNotEmpty(n, a),
    (n, a) => new L5Validator().checkNoDuplicateTransitions(n, a),
  ],
};
