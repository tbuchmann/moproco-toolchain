grammar L2

// L1 provides all terminal rules; L2 inherits them via this import.
import '../../../l1/src/grammar/l1'

entry L2Document:
    (requirements+=RequirementDecl | qualityAttributes+=QualityAttributeDecl)*;

// ── Requirement ───────────────────────────────────────────────────────────────

RequirementDecl:
    'requirement' id=ID '{'
        ('type'        ':' type=RequirementType)?
        'actor'        ':' actorRef=[ActorDecl:ID]
        'narrative'    ':' narrative=(STRING | ML_STRING)
        ('status'      ':' status=RequirementStatus)?
        ('constraints' ':' '[' constraints+=ID (',' constraints+=ID)* ']')?
        ('quality'     ':' '[' quality+=ID   (',' quality+=ID)*   ']')?
        scenarios+=ScenarioDecl*
    '}';

RequirementType   returns string: 'functional' | 'non-functional' | 'constraint';
RequirementStatus returns string: 'proposed' | 'accepted' | 'deprecated';

// ── Scenario ──────────────────────────────────────────────────────────────────

ScenarioDecl:
    'scenario' title=STRING '{'
        ('tags'       ':' '[' tags+=ID (',' tags+=ID)* ']')?
        ('priority'   ':' priority=Priority)?
        ('parameters' '{' parameters+=ParameterDecl+ '}')?
        context=ScenarioContext
        action=ActionDecl
        outcomes=OutcomesDecl
    '}';

Priority returns string: 'high' | 'medium' | 'low';

ParameterDecl:
    name=ID ':' type=TypeExpr
    (('in' min=INT '..' max=INT)
    | ('=' defaultVal=STRING))?;

// ── Context block ─────────────────────────────────────────────────────────────

ScenarioContext:
    'context' '{'
        entities+=EntityInstantiation+
        'actor' ':' actorRef=[ActorDecl:ID]
    '}';

EntityInstantiation:
    bindingName=ID '=' entityType=ID '{'
        fields+=FieldAssignment*
    '}';

FieldAssignment:
    name=ID ':' value=FieldValue;

FieldValue:
    {infer LiteralValue}   value=(STRING | INT | FLOAT | BOOL | ID)
  | {infer InstancesValue} count=INT 'instances' 'of' type=ID ('{' filters+=FieldAssignment+ '}')?
  | {infer AnyValue}       'any' type=ID;

// ── Action block ──────────────────────────────────────────────────────────────

ActionDecl:
    'action' '{'
        'call' ':' call=QualifiedName
        ('input' ':' '{' inputs+=FieldAssignment* '}')?
    '}';

// ── Outcomes block ────────────────────────────────────────────────────────────

OutcomesDecl:
    'outcomes' '{'
        (state=StateOutcome)?
        (timing=TimingOutcome)?
        (error=ErrorOutcome)?
        (sideEffects=SideEffectOutcome)?
    '}';

StateOutcome:
    'state' '{' assertions+=BoolAssertion+ '}';

BoolAssertion:
    left=QualifiedName op=CompOp right=(STRING | INT | FLOAT | BOOL | ID);

TimingOutcome:
    'timing' '{'
        'within' ':' within=DURATION
        ('sla_ref' ':' slaRef=[QualityAttributeDecl:ID])?
    '}';

ErrorOutcome:
    'error' '{'
        'code'   ':' code=INT
        'reason' ':' reason=STRING
    '}';

SideEffectOutcome:
    'side_effects' '{' events+=EventEmission+ '}';

EventEmission:
    'event' 'emitted' ':' eventType=ID '{' fields+=FieldAssignment* '}';

// ── Quality Attribute ─────────────────────────────────────────────────────────

QualityAttributeDecl:
    'quality_attribute' id=ID '{'
        'category'   ':' category=ID
        'statement'  ':' statement=(STRING | ML_STRING)
        'measurable' ':' measurable=BOOL
        ('threshold' ':' threshold=STRING)?
    '}';

// ── Type expressions (for scenario parameters) ────────────────────────────────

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
