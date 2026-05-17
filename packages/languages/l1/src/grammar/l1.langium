grammar L1

// Terminals are defined here and inherited by L2 (which imports this grammar).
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

entry L1Document:
    context=ContextDecl
    actors+=ActorDecl+
    glossary=GlossaryDecl?;

ContextDecl:
    'context' name=STRING '{'
        ('version'     ':' version=STRING)?
        ('domain'      ':' domain=STRING)?
        ('description' ':' description=(STRING | ML_STRING))?
    '}';

ActorDecl:
    'actor' name=ID '{'
        'goal' ':' goal=(STRING | ML_STRING)
        ('domain'      ':' domain=ID)?
        ('description' ':' description=(STRING | ML_STRING))?
    '}';

GlossaryDecl:
    'glossary' '{'
        terms+=TermDecl+
    '}';

TermDecl:
    name=ID ':' definition=(STRING | ML_STRING);
