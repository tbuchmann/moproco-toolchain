grammar L4

// L3 provides all terminal rules and TypeExpr/QualifiedName; inherited via this import.
import '../../../l3/src/grammar/l3'

entry L4Document:
    boundedContexts+=BoundedContextDecl+;

BoundedContextDecl:
    'bounded_context' name=ID '{'
        ('owns'       ':' '[' owns+=[EntityDecl:ID]
            (',' owns+=[EntityDecl:ID])* ']')?
        ('depends_on' ':' '[' dependsOn+=[BoundedContextDecl:ID]
            (',' dependsOn+=[BoundedContextDecl:ID])* ']')?
        inboundPorts+=InboundPortDecl*
        outboundPorts+=OutboundPortDecl*
        decisions+=DecisionDecl*
    '}';

InboundPortDecl:
    'inbound_port' name=ID '{'
        operation=OperationDecl
        ('sla'  ':' slaRef=ID)?
        ('tags' ':' '[' tags+=ID (',' tags+=ID)* ']')?
    '}';

OutboundPortDecl:
    'outbound_port' name=ID '{'
        operation=OperationDecl
        ('fallback' ':' fallback=ID)?
        ('tags'     ':' '[' tags+=ID (',' tags+=ID)* ']')?
    '}';

OperationDecl:
    name=ID '(' (params+=ParamDecl (',' params+=ParamDecl)*)? ')' ':' returnType=TypeExpr;

ParamDecl:
    name=ID ':' type=TypeExpr;

DecisionDecl:
    'decision' id=ID '{'
        'title'     ':' title=STRING
        'status'    ':' status=DecisionStatus
        'options'   ':' '[' options+=STRING (',' options+=STRING)* ']'
        ('chosen'    ':' chosen=STRING)?
        ('rationale' ':' rationale=(STRING | ML_STRING))?
    '}';

DecisionStatus returns string: 'proposed' | 'decided' | 'deprecated';
