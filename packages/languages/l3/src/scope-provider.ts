import { DefaultScopeProvider, type ReferenceInfo, type Scope } from 'langium';
import type { LangiumServices } from 'langium/lsp';

// L3 has no cross-document references — all type refs resolve within the same document
// via Langium's default scope provider (same-document named elements).
export class L3ScopeProvider extends DefaultScopeProvider {
  constructor(services: LangiumServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo): Scope {
    return super.getScope(context);
  }
}
