import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type {
  L3AstType, L3Document, EntityDecl, ValueObjectDecl, AggregateDecl, EnumDecl,
  L3Declaration,
} from './generated/ast.js';

function entities(doc: L3Document): EntityDecl[] {
  return (doc.declarations as L3Declaration[]).filter(
    (d): d is EntityDecl => d.$type === 'EntityDecl',
  );
}
function valueObjects(doc: L3Document): ValueObjectDecl[] {
  return (doc.declarations as L3Declaration[]).filter(
    (d): d is ValueObjectDecl => d.$type === 'ValueObjectDecl',
  );
}
function aggregates(doc: L3Document): AggregateDecl[] {
  return (doc.declarations as L3Declaration[]).filter(
    (d): d is AggregateDecl => d.$type === 'AggregateDecl',
  );
}
function enums(doc: L3Document): EnumDecl[] {
  return (doc.declarations as L3Declaration[]).filter(
    (d): d is EnumDecl => d.$type === 'EnumDecl',
  );
}

export class L3Validator {

  // [L3-VAL-01] Unique entity names within document
  checkUniqueEntityNames(doc: L3Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const e of entities(doc)) {
      if (seen.has(e.name)) {
        accept('error', `Duplicate entity name: ${e.name}`, { node: e, property: 'name', code: 'L3-VAL-01' });
      }
      seen.add(e.name);
    }
  }

  // [L3-VAL-02] Unique value object names within document
  checkUniqueValueObjectNames(doc: L3Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const vo of valueObjects(doc)) {
      if (seen.has(vo.name)) {
        accept('error', `Duplicate value_object name: ${vo.name}`, { node: vo, property: 'name', code: 'L3-VAL-02' });
      }
      seen.add(vo.name);
    }
  }

  // [L3-VAL-03] Unique enum names within document
  checkUniqueEnumNames(doc: L3Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const en of enums(doc)) {
      if (seen.has(en.name)) {
        accept('error', `Duplicate enum name: ${en.name}`, { node: en, property: 'name', code: 'L3-VAL-03' });
      }
      seen.add(en.name);
    }
  }

  // [L3-VAL-04] Unique aggregate names within document
  checkUniqueAggregateNames(doc: L3Document, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const agg of aggregates(doc)) {
      if (seen.has(agg.name)) {
        accept('error', `Duplicate aggregate name: ${agg.name}`, { node: agg, property: 'name', code: 'L3-VAL-04' });
      }
      seen.add(agg.name);
    }
  }

  // [L3-VAL-05] Enum must have at least one variant
  checkEnumNotEmpty(en: EnumDecl, accept: ValidationAcceptor): void {
    if (!en.values || en.values.length === 0) {
      accept('error', 'enum must declare at least one value', { node: en, code: 'L3-VAL-05' });
    }
  }

  // [L3-VAL-06] Aggregate must declare a root entity
  checkAggregateHasRoot(agg: AggregateDecl, accept: ValidationAcceptor): void {
    if (!agg.root) {
      accept('error', 'aggregate must declare a root entity', { node: agg, code: 'L3-VAL-06' });
    }
  }

  // [L3-VAL-07] No duplicate field names within an entity
  checkUniqueEntityFields(entity: EntityDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const field of entity.fields) {
      if (seen.has(field.name)) {
        accept('error', `Duplicate field name: ${field.name}`, { node: field, property: 'name', code: 'L3-VAL-07' });
      }
      seen.add(field.name);
    }
  }

  // [L3-VAL-08] No duplicate field names within a value object
  checkUniqueValueObjectFields(vo: ValueObjectDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const field of vo.fields) {
      if (seen.has(field.name)) {
        accept('error', `Duplicate field name: ${field.name}`, { node: field, property: 'name', code: 'L3-VAL-08' });
      }
      seen.add(field.name);
    }
  }

  // [L3-VAL-09] No duplicate invariant IDs within an entity
  checkUniqueEntityInvariants(entity: EntityDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const inv of entity.invariants) {
      if (seen.has(inv.id)) {
        accept('error', `Duplicate invariant id: ${inv.id}`, { node: inv, property: 'id', code: 'L3-VAL-09' });
      }
      seen.add(inv.id);
    }
  }

  // [L3-VAL-10] No duplicate invariant IDs within a value object
  checkUniqueValueObjectInvariants(vo: ValueObjectDecl, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const inv of vo.invariants) {
      if (seen.has(inv.id)) {
        accept('error', `Duplicate invariant id: ${inv.id}`, { node: inv, property: 'id', code: 'L3-VAL-10' });
      }
      seen.add(inv.id);
    }
  }

  // [L3-VAL-11] Aggregate root should appear in its members list (advisory)
  checkAggregateRootInMembers(agg: AggregateDecl, accept: ValidationAcceptor): void {
    if (!agg.root?.ref || !agg.members || agg.members.length === 0) return;
    const rootName = agg.root.ref.name;
    const memberNames = agg.members.map(r => r.ref?.name).filter(Boolean);
    if (!memberNames.includes(rootName)) {
      accept('warning', `Aggregate root '${rootName}' is not listed in members — consider adding it`, {
        node: agg, code: 'L3-VAL-11',
      });
    }
  }
}

export const L3ValidationChecks: ValidationChecks<L3AstType> = {
  L3Document:      [
    (n, a) => new L3Validator().checkUniqueEntityNames(n, a),
    (n, a) => new L3Validator().checkUniqueValueObjectNames(n, a),
    (n, a) => new L3Validator().checkUniqueEnumNames(n, a),
    (n, a) => new L3Validator().checkUniqueAggregateNames(n, a),
  ],
  EnumDecl:        [(n, a) => new L3Validator().checkEnumNotEmpty(n, a)],
  AggregateDecl:   [
    (n, a) => new L3Validator().checkAggregateHasRoot(n, a),
    (n, a) => new L3Validator().checkAggregateRootInMembers(n, a),
  ],
  EntityDecl:      [
    (n, a) => new L3Validator().checkUniqueEntityFields(n, a),
    (n, a) => new L3Validator().checkUniqueEntityInvariants(n, a),
  ],
  ValueObjectDecl: [
    (n, a) => new L3Validator().checkUniqueValueObjectFields(n, a),
    (n, a) => new L3Validator().checkUniqueValueObjectInvariants(n, a),
  ],
};
