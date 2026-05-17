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
import type { EntityDecl } from '@sdd/l3';
import type { L4Document } from './generated/ast.js';

export class L4ScopeProvider extends DefaultScopeProvider {
  private readonly docs: LangiumDocuments;

  constructor(services: LangiumServices) {
    super(services);
    this.docs = services.shared.workspace.LangiumDocuments;
  }

  override getScope(context: ReferenceInfo): Scope {
    if (context.property === 'owns') {
      return this.getScopeForL3Entities();
    }
    if (context.property === 'dependsOn') {
      return this.getScopeForBoundedContexts();
    }
    return super.getScope(context);
  }

  private getScopeForL3Entities(): Scope {
    const l3Docs = stream(this.docs.all)
      .filter((doc: LangiumDocument) => doc.uri.path.endsWith('.l3.spec'))
      .toArray();

    const entities: AstNodeDescription[] = [];
    for (const l3Doc of l3Docs) {
      const root = l3Doc.parseResult.value as { declarations?: Array<{ $type: string } & EntityDecl> };
      for (const decl of root.declarations ?? []) {
        if (decl.$type === 'EntityDecl') {
          const entity = decl as unknown as EntityDecl;
          entities.push(this.descriptions.createDescription(entity, entity.name));
        }
      }
    }
    return this.createScope(entities);
  }

  private getScopeForBoundedContexts(): Scope {
    const l4Docs = stream(this.docs.all)
      .filter((doc: LangiumDocument) => doc.uri.path.endsWith('.l4.spec'))
      .toArray();

    const bcs: AstNodeDescription[] = [];
    for (const l4Doc of l4Docs) {
      const l4 = l4Doc.parseResult.value as L4Document;
      for (const bc of l4.boundedContexts ?? []) {
        bcs.push(this.descriptions.createDescription(bc, bc.name));
      }
    }
    return this.createScope(bcs);
  }
}
