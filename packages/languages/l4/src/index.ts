export * from './generated/ast.js';

export { L4Validator, L4ValidationChecks } from './validator.js';
export { L4ScopeProvider }                 from './scope-provider.js';

import type { DefaultSharedModuleContext } from 'langium/lsp';
import { createDefaultModule, createDefaultSharedModule } from 'langium/lsp';
import { inject }                                          from 'langium';
import { L4GeneratedModule, L4GeneratedSharedModule }     from './generated/module.js';
import { L4Validator, L4ValidationChecks }                from './validator.js';
import { L4ScopeProvider }                                from './scope-provider.js';

export function createL4Services(context: DefaultSharedModuleContext) {
  const shared = inject(
    createDefaultSharedModule(context),
    L4GeneratedSharedModule,
  );
  const L4 = inject(
    createDefaultModule({ shared }),
    L4GeneratedModule,
    {
      validation: { L4Validator: () => new L4Validator() },
      references: { ScopeProvider: (services) => new L4ScopeProvider(services) },
    },
  );
  L4.validation.ValidationRegistry.register(L4ValidationChecks, L4.validation.L4Validator);
  return { shared, L4 };
}

export type L4Services = ReturnType<typeof createL4Services>['L4'];
