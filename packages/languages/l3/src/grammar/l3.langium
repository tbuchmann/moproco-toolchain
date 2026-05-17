grammar L3

// Terminals defined here; inherited by L4 and L5 via grammar imports.
terminal ID:        /[a-zA-Z][a-zA-Z0-9_\-]*/;
terminal ML_STRING: /"""[\s\S]*?"""/;
terminal STRING:    /"([^"\\]|\\.)*"/;
terminal INT:       /[0-9]+/;
terminal FLOAT:     /[0-9]+\.[0-9]+/;
terminal BOOL:      /true|false/;
terminal DURATION:  /[0-9]+(ms|s|m|h)/;

hidden terminal WS:         /\s+/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n]*/;

entry L3Document:
    declarations+=L3Declaration+;

L3Declaration:
    EntityDecl | ValueObjectDecl | EnumDecl | AggregateDecl;

// ── Entity ────────────────────────────────────────────────────────────────────

EntityDecl:
    'entity' name=ID '{'
        fields+=FieldDecl*
        invariants+=InvariantDecl*
        derived+=DerivedDecl*
    '}';

// ── Value Object ──────────────────────────────────────────────────────────────

ValueObjectDecl:
    'value_object' name=ID '{'
        fields+=FieldDecl+
        invariants+=InvariantDecl*
    '}';

// ── Aggregate ─────────────────────────────────────────────────────────────────

AggregateDecl:
    'aggregate' name=ID '{'
        'root' ':' root=[EntityDecl:ID]
        ('members' ':' '[' members+=[EntityDecl:ID] (',' members+=[EntityDecl:ID])* ']')?
    '}';

// ── Enum ──────────────────────────────────────────────────────────────────────

EnumDecl:
    'enum' name=ID '{'
        values+=ID (',' values+=ID)* ','?
    '}';

// ── Fields ────────────────────────────────────────────────────────────────────

FieldDecl:
    name=ID ':' type=TypeExpr
    ('[' modifiers+=FieldModifier (',' modifiers+=FieldModifier)* ']')?
    ('[' 'initial' ':' initial=ID ']')?;

FieldModifier:
    {infer IdentityModifier}  'identity'
  | {infer RequiredModifier}  'required'
  | {infer OptionalModifier}  'optional'
  | {infer OrderedModifier}   'ordered'
  | {infer UniqueModifier}    'unique'
  | {infer ImmutableModifier} 'immutable'
  | {infer MinModifier}       'min' ':' value=INT
  | {infer MaxModifier}       'max' ':' value=INT;

// ── Invariants ────────────────────────────────────────────────────────────────

InvariantDecl:
    'invariant' id=ID ':' expression=InvariantExpr;

InvariantExpr:
    OrExpr;

OrExpr infers InvariantExpr:
    AndExpr ({infer OrExpr.left=current} 'or' right=AndExpr)*;

AndExpr infers InvariantExpr:
    NotExpr ({infer AndExpr.left=current} 'and' right=NotExpr)*;

NotExpr infers InvariantExpr:
    {infer NotExpr} 'not' operand=AtomicInvariant
  | AtomicInvariant;

AtomicInvariant infers InvariantExpr:
    CollectionAssertion | SimpleAssertion | '(' InvariantExpr ')';

SimpleAssertion:
    left=QualifiedName op=CompOp right=LiteralOrNull;

CollectionAssertion:
    collection=QualifiedName '.' op=('all' | 'any' | 'none')
    '(' param=ID '=>' body=InvariantExpr ')';

LiteralOrNull:
    {infer LiteralVal} value=(STRING | INT | FLOAT | BOOL | ID)
  | {infer NullVal}    'null';

// ── Derived fields ────────────────────────────────────────────────────────────

DerivedDecl:
    'derived' ':' name=ID '=' expression=STRING;

// ── Type expressions (also inherited by L4 and L5) ───────────────────────────

TypeExpr:
    ScalarTypeExpr | ListTypeExpr | RefTypeExpr | OptionalTypeExpr;

ScalarTypeExpr:
    name=( 'UUID' | 'String' | 'Int' | 'Float' | 'Boolean' |
           'Date' | 'DateTime' | 'Duration' | ID );

ListTypeExpr:
    'list' '<' element=TypeExpr '>';

RefTypeExpr:
    'ref' entity=ID;

OptionalTypeExpr:
    'optional' '<' inner=TypeExpr '>';

// ── Shared helpers ────────────────────────────────────────────────────────────

QualifiedName returns string: ID ('.' ID)*;
CompOp        returns string: '==' | '!=' | '>=' | '<=' | '>' | '<';
