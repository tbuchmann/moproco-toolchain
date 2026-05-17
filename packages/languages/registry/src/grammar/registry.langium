grammar Registry

// Standalone grammar — defines its own terminals.
terminal ID:        /[a-zA-Z][a-zA-Z0-9_\-]*/;
terminal ML_STRING: /"""[\s\S]*?"""/;
terminal STRING:    /"([^"\\]|\\.)*"/;
terminal BOOL:      /true|false/;

hidden terminal WS:         /\s+/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n]*/;

entry RegistryDocument:
    GlobalRegistry | BCRegistry;

// ── Global Registry ───────────────────────────────────────────────────────────

GlobalRegistry:
    'renderer-registry' name=STRING '{'
        rendererTypes=RendererTypesBlock
        sealedRules=SealedRulesBlock
        defaults=DefaultsBlock?
        boundedContexts=BCDeclarationsBlock
        contracts=ContractsBlock?
    '}';

RendererTypesBlock:
    'renderer-types' '{' types+=RendererTypeDecl+ '}';

RendererTypeDecl:
    name=ID '{'
        ('lossy' ':' '[' lossy+=ID (',' lossy+=ID)* ']')?
        ('mode'  ':' mode=RendererMode)?
    '}';

RendererMode returns string: 'deterministic' | 'llm-assisted';

SealedRulesBlock:
    'sealed-rules' '{' rules+=SealedRule+ '}';

SealedRule:
    key=ID ':' value=(BOOL | STRING);

DefaultsBlock:
    'defaults' '{' entries+=DefaultEntry+ '}';

DefaultEntry:
    key=ID ':' value=(BOOL | STRING | ID);

BCDeclarationsBlock:
    'bounded-contexts' '{' declarations+=BCDecl+ '}';

BCDecl:
    name=ID '{'
        'language' ':' language=ID
        'registry' ':' registryPath=STRING
    '}';

ContractsBlock:
    'contracts' '{' pacts+=PactContractDecl+ '}';

PactContractDecl:
    'pact' title=STRING '{'
        'consumer' ':' consumer=ID
        'provider' ':' provider=ID
        'renderer' ':' renderer=ID
        'output'   ':' outputPath=STRING
    '}';

// ── BC Registry ───────────────────────────────────────────────────────────────

BCRegistry:
    'renderer-registry' 'bounded-context' bcName=STRING '{'
        'inherits'   ':' inherits=ID
        'language'   ':' language=ID
        ('framework' ':' framework=ID)?
        localTypes=LocalRendererTypesBlock?
        scope=ScopeBlock?
        renderers+=RendererInstanceDecl*
        pipelines+=PipelineDecl*
        localRules=LocalRulesBlock?
    '}';

LocalRendererTypesBlock:
    'renderer-types' '{' types+=RendererTypeDecl+ '}';

ScopeBlock:
    'scope' '{'
        ('from'    ':' from=ScopeLayer)?
        ('include' ':' include=ScopeInclude)?
        ('exclude' ':' 'tags' '[' excludeTags+=ID (',' excludeTags+=ID)* ']')?
    '}';

ScopeLayer returns string: 'L2' | 'L3' | 'L4' | 'L5';

ScopeInclude:
    {infer TagInclude} 'tags' '[' tags+=ID (',' tags+=ID)* ']'
  | {infer AllInclude} 'all';

RendererInstanceDecl:
    'renderer' name=ID '{'
        'type'        ':' type=ID
        ('language'   ':' language=ID)?
        ('version'    ':' version=STRING)?
        ('style'      ':' style=RendererStyle)?
        ('filter'     ':' 'tags' '[' filterTags+=ID (',' filterTags+=ID)* ']')?
        'output'      ':' outputPath=STRING
        fixtures=FixturesDecl?
        ('lossy-accept' ':' '[' lossyAccept+=ID (',' lossyAccept+=ID)* ']')?
    '}';

RendererStyle returns string: 'unit' | 'integration' | 'e2e';

FixturesDecl:
    'fixtures' '{' entries+=FixtureEntry+ '}';

FixtureEntry:
    key=ID ':' value=STRING;

PipelineDecl:
    'pipeline' name=ID '{'
        'steps' ':' '[' steps+=PipelineStep (',' steps+=PipelineStep)* ']'
    '}';

PipelineStep:
    {infer NamedStep}  ref=ID
  | {infer InlineStep} inlineRenderer=RendererInstanceDecl;

LocalRulesBlock:
    'rules' '{' rules+=LocalRule+ '}';

LocalRule:
    key=ID ':' value=BOOL;
