import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type {
  L4AstType, L4Document, BoundedContextDecl, OperationDecl,
} from './generated/ast.js';

export class L4Validator {

  // [L4-VAL-01] Unique bounded context names within document
  checkUniqueBCNames(doc: L4Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const bc of doc.boundedContexts) {
      if (seen.has(bc.name)) {
        accept('error', `Duplicate bounded_context name: ${bc.name}`, {
          node: bc, property: 'name', code: 'L4-VAL-01',
        });
      }
      seen.add(bc.name);
    }
  }

  // [L4-VAL-02] BC must own at least one entity
  checkBCOwnsEntities(bc: BoundedContextDecl, accept: ValidationAcceptor): void {
    if (!bc.owns || bc.owns.length === 0) {
      accept('error', 'bounded_context must own at least one entity', {
        node: bc, code: 'L4-VAL-02',
      });
    }
  }

  // [L4-VAL-03] BC must not depend on itself
  checkNoSelfDependency(bc: BoundedContextDecl, accept: ValidationAcceptor): void {
    for (const dep of bc.dependsOn ?? []) {
      if (dep.ref?.name === bc.name) {
        accept('error', `bounded_context '${bc.name}' cannot depend on itself`, {
          node: bc, code: 'L4-VAL-03',
        });
      }
    }
  }

  // [L4-VAL-04] Unique port names (inbound + outbound) within a BC
  checkUniquePortNames(bc: BoundedContextDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const port of [...(bc.inboundPorts ?? []), ...(bc.outboundPorts ?? [])]) {
      if (seen.has(port.name)) {
        accept('error', `Duplicate port name: ${port.name}`, {
          node: port, property: 'name', code: 'L4-VAL-04',
        });
      }
      seen.add(port.name);
    }
  }

  // [L4-VAL-05] Unique operation names within a port
  checkUniqueOperationNames(op: OperationDecl, accept: ValidationAcceptor): void {
    // Operations are checked at the port level; Langium ensures the container
    // is an InboundPortDecl or OutboundPortDecl. Collect siblings from parent.
    const parent = op.$container as { operations?: OperationDecl[] };
    if (!parent?.operations) return;
    const seen = new Set<string>();
    for (const sibling of parent.operations) {
      if (seen.has(sibling.name)) {
        accept('error', `Duplicate operation name: ${sibling.name}`, {
          node: sibling, property: 'name', code: 'L4-VAL-05',
        });
      }
      seen.add(sibling.name);
    }
  }

  // [L4-VAL-06] BC must declare at least one inbound port
  checkBCHasInboundPort(bc: BoundedContextDecl, accept: ValidationAcceptor): void {
    if (!bc.inboundPorts || bc.inboundPorts.length === 0) {
      accept('warning', 'bounded_context has no inbound ports — it cannot be called by other contexts', {
        node: bc, code: 'L4-VAL-06',
      });
    }
  }

  // [L4-VAL-07] Decision must have a non-empty rationale
  checkDecisionHasRationale(bc: BoundedContextDecl, accept: ValidationAcceptor): void {
    for (const decision of bc.decisions ?? []) {
      if (!decision.rationale || decision.rationale.trim() === '') {
        accept('error', `Decision '${decision.id}' must include a rationale`, {
          node: decision, property: 'rationale', code: 'L4-VAL-07',
        });
      }
    }
  }

  // [L4-VAL-08] Unique decision IDs within a BC
  checkUniqueDecisionIds(bc: BoundedContextDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const decision of bc.decisions ?? []) {
      if (seen.has(decision.id)) {
        accept('error', `Duplicate decision ID: ${decision.id}`, {
          node: decision, property: 'id', code: 'L4-VAL-08',
        });
      }
      seen.add(decision.id);
    }
  }

  // [L4-VAL-09] No duplicate dependsOn references within a BC
  checkNoDuplicateDependencies(bc: BoundedContextDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const dep of bc.dependsOn ?? []) {
      const name = dep.ref?.name ?? dep.$refText;
      if (seen.has(name)) {
        accept('warning', `Duplicate dependsOn reference: ${name}`, {
          node: bc, code: 'L4-VAL-09',
        });
      }
      seen.add(name);
    }
  }
}

export const L4ValidationChecks: ValidationChecks<L4AstType> = {
  L4Document:          [
    (n, a) => new L4Validator().checkUniqueBCNames(n, a),
  ],
  BoundedContextDecl:  [
    (n, a) => new L4Validator().checkBCOwnsEntities(n, a),
    (n, a) => new L4Validator().checkNoSelfDependency(n, a),
    (n, a) => new L4Validator().checkUniquePortNames(n, a),
    (n, a) => new L4Validator().checkBCHasInboundPort(n, a),
    (n, a) => new L4Validator().checkDecisionHasRationale(n, a),
    (n, a) => new L4Validator().checkUniqueDecisionIds(n, a),
    (n, a) => new L4Validator().checkNoDuplicateDependencies(n, a),
  ],
  OperationDecl:       [(n, a) => new L4Validator().checkUniqueOperationNames(n, a)],
};
