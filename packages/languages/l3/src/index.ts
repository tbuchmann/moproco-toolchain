export * from './generated/ast.js';

export { L3Validator, L3ValidationChecks } from './validator.js';
export { L3ScopeProvider }                 from './scope-provider.js';

import type { DefaultSharedModuleContext } from 'langium/lsp';
import { createDefaultModule, createDefaultSharedModule } from 'langium/lsp';
import { inject }                                          from 'langium';
import { L3GeneratedModule, L3GeneratedSharedModule }     from './generated/module.js';
import { L3Validator, L3ValidationChecks }                from './validator.js';
import { L3ScopeProvider }                                from './scope-provider.js';

export function createL3Services(context: DefaultSharedModuleContext) {
  const shared = inject(
    createDefaultSharedModule(context),
    L3GeneratedSharedModule,
  );
  const L3 = inject(
    createDefaultModule({ shared }),
    L3GeneratedModule,
    {
      validation: { L3Validator: () => new L3Validator() },
      references: { ScopeProvider: (services) => new L3ScopeProvider(services) },
    },
  );
  L3.validation.ValidationRegistry.register(L3ValidationChecks, L3.validation.L3Validator);
  return { shared, L3 };
}

export type L3Services = ReturnType<typeof createL3Services>['L3'];
