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
import type { L1Document } from '@sdd/l1';

export class L2ScopeProvider extends DefaultScopeProvider {
  private readonly docs: LangiumDocuments;

  constructor(services: LangiumServices) {
    super(services);
    this.docs = services.shared.workspace.LangiumDocuments;
  }

  override getScope(context: ReferenceInfo): Scope {
    if (context.property === 'actorRef') {
      return this.getScopeForActors();
    }
    return super.getScope(context);
  }

  private getScopeForActors(): Scope {
    const l1Docs = stream(this.docs.all)
      .filter((doc: LangiumDocument) => doc.uri.path.endsWith('.l1.spec'))
      .toArray();

    const actors: AstNodeDescription[] = [];
    for (const l1Doc of l1Docs) {
      const l1 = l1Doc.parseResult.value as L1Document;
      for (const actor of l1.actors) {
        actors.push(this.descriptions.createDescription(actor, actor.name));
      }
    }
    return this.createScope(actors);
  }
}
