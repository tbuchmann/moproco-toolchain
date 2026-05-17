grammar L5

// L4 (which imports L3) provides terminals, TypeExpr, QualifiedName, InboundPortDecl.
import '../../../l4/src/grammar/l4'

entry L5Document:
    declarations+=L5Declaration+;

L5Declaration:
    APIDecl | StateMachineDecl | SchemaDecl;

APIDecl:
    'api' name=ID '{'
        'version'    ':' version=STRING
        ('base_path' ':' basePath=STRING)?
        endpoints+=EndpointDecl+
    '}';

EndpointDecl:
    'endpoint' method=HttpMethod path=PathPattern '{'
        ('path'    ':' '{' pathParams+=ParamSpec+ '}')?
        ('query'   ':' '{' queryParams+=ParamSpec+ '}')?
        ('request' ':' request=TypeExpr)?
        responses+=ResponseDecl+
        ('maps_to' ':' mapsTo=[InboundPortDecl:QualifiedName])?
        ('tags'    ':' '[' tags+=ID (',' tags+=ID)* ']')?
    '}';

HttpMethod  returns string: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
PathPattern returns string: ('/' (ID | ('{' ID '}')))*;

ParamSpec:
    name=ID ':' type=TypeExpr ('[' 'required' ']')?;

ResponseDecl:
    'response' statusCode=INT ':' type=TypeExpr ('[' normRef=ID ']')?;

StateMachineDecl:
    'state_machine' name=ID '{'
        'entity' ':' entityField=QualifiedName
        transitions+=TransitionDecl+
    '}';

TransitionDecl:
    from=ID '--[' event=ID ']-->' to=ID ('[' guard=STRING ']')?;

SchemaDecl:
    'schema' name=ID '{'
        fields+=SchemaFieldDecl+
        ('extends' ':' extends=[SchemaDecl:ID])?
    '}';

SchemaFieldDecl:
    name=ID ':' type=TypeExpr
    ('[' modifiers+=SchemaFieldModifier (',' modifiers+=SchemaFieldModifier)* ']')?;

SchemaFieldModifier returns string: 'required' | 'optional' | 'immutable';
