export * from './generated/ast.js';

export { L5Validator, L5ValidationChecks } from './validator.js';
export { L5ScopeProvider }                 from './scope-provider.js';

import type { DefaultSharedModuleContext } from 'langium/lsp';
import { createDefaultModule, createDefaultSharedModule } from 'langium/lsp';
import { inject }                                          from 'langium';
import { L5GeneratedModule, L5GeneratedSharedModule }     from './generated/module.js';
import { L5Validator, L5ValidationChecks }                from './validator.js';
import { L5ScopeProvider }                                from './scope-provider.js';

export function createL5Services(context: DefaultSharedModuleContext) {
  const shared = inject(
    createDefaultSharedModule(context),
    L5GeneratedSharedModule,
  );
  const L5 = inject(
    createDefaultModule({ shared }),
    L5GeneratedModule,
    {
      validation: { L5Validator: () => new L5Validator() },
      references: { ScopeProvider: (services) => new L5ScopeProvider(services) },
    },
  );
  L5.validation.ValidationRegistry.register(L5ValidationChecks, L5.validation.L5Validator);
  return { shared, L5 };
}

export type L5Services = ReturnType<typeof createL5Services>['L5'];
