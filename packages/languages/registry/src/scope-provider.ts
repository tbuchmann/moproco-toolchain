import { DefaultScopeProvider, type ReferenceInfo, type Scope } from 'langium';
import type { LangiumServices } from 'langium/lsp';

// Registry cross-references (renderer instance type → renderer type, pipeline stage → renderer instance)
// are resolved within the same registry document — Langium's default scope provider handles them.
export class RegistryScopeProvider extends DefaultScopeProvider {
  constructor(services: LangiumServices) {
    super(services);
  }

  override getScope(context: ReferenceInfo): Scope {
    return super.getScope(context);
  }
}
