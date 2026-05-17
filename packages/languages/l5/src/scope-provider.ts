import {
  DefaultScopeProvider,
  type AstNodeDescription,
  type LangiumDocument,
  type ReferenceInfo,
  type Scope,
  stream,
} from 'langium';
import type { LangiumDocuments } from 'langium';
import type { LangiumServices } from 'langium/lsp';

export class L5ScopeProvider extends DefaultScopeProvider {
  private readonly docs: LangiumDocuments;

  constructor(services: LangiumServices) {
    super(services);
    this.docs = services.shared.workspace.LangiumDocuments;
  }

  override getScope(context: ReferenceInfo): Scope {
    if (context.property === 'mapsTo') {
      return this.getScopeForInboundPorts();
    }
    return super.getScope(context);
  }

  private getScopeForInboundPorts(): Scope {
    const l4Docs = stream(this.docs.all)
      .filter((doc: LangiumDocument) => doc.uri.path.endsWith('.l4.spec'))
      .toArray();

    const ports: AstNodeDescription[] = [];
    for (const l4Doc of l4Docs) {
      const root = l4Doc.parseResult.value as {
        boundedContexts?: Array<{ name: string; inboundPorts?: Array<{ name: string; $type: string }> }>
      };
      for (const bc of root.boundedContexts ?? []) {
        for (const port of bc.inboundPorts ?? []) {
          const qualifiedName = `${bc.name}.${port.name}`;
          ports.push(this.descriptions.createDescription(port as never, qualifiedName));
          ports.push(this.descriptions.createDescription(port as never, port.name));
        }
      }
    }
    return this.createScope(ports);
  }
}
