// Re-export generated AST types (available after `pnpm langium:generate`)
export * from './generated/ast.js';

export { L1Validator, L1ValidationChecks } from './validator.js';
export { L1ScopeProvider }                 from './scope-provider.js';
export { renderL1ToMarkdown }              from './markdown-renderer.js';

// ── Service factory ───────────────────────────────────────────────────────────
// Wires up the Langium services for L1 (parser, validator, scope provider).
// Import path `./generated/module.js` exists after `pnpm langium:generate`.

import type { DefaultSharedModuleContext, LangiumSharedServices } from 'langium/lsp';
import { createDefaultModule, createDefaultSharedModule }         from 'langium/lsp';
import { inject }                                                  from 'langium';
import { L1GeneratedModule, L1GeneratedSharedModule }             from './generated/module.js';
import { L1Validator, L1ValidationChecks }                        from './validator.js';
import { L1ScopeProvider }                                        from './scope-provider.js';

export function createL1Services(context: DefaultSharedModuleContext) {
  const shared = inject(
    createDefaultSharedModule(context),
    L1GeneratedSharedModule,
  );
  const L1 = inject(
    createDefaultModule({ shared }),
    L1GeneratedModule,
    {
      validation:  { L1Validator: () => new L1Validator() },
      references:  { ScopeProvider: (services) => new L1ScopeProvider(services) },
    },
  );
  L1.validation.ValidationRegistry.register(L1ValidationChecks, L1.validation.L1Validator);
  return { shared, L1 };
}

export type L1Services = ReturnType<typeof createL1Services>['L1'];
