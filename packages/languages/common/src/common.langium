grammar Common

// Fragment grammars cannot have parser rules — only terminal rules are allowed here.
// Parser rules would make Langium require an 'entry' rule and treat this as a
// standalone language. All shared parser rules live in the entry grammars instead.

terminal ID:        /[a-zA-Z][a-zA-Z0-9_\-]*/;
// ML_STRING must be ordered before STRING so the lexer matches triple-quotes first.
terminal ML_STRING: /"""[\s\S]*?"""/;
terminal STRING:    /"([^"\\]|\\.)*"/;
terminal INT:       /[0-9]+/;
terminal FLOAT:     /[0-9]+\.[0-9]+/;
terminal BOOL:      /true|false/;
terminal DURATION:  /[0-9]+(ms|s|m|h)/;

hidden terminal WS:         /\s+/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n]*/;
