export * from './generated/ast.js';

export { L2Validator, L2ValidationChecks } from './validator.js';
export { L2ScopeProvider }                 from './scope-provider.js';

import type { DefaultSharedModuleContext } from 'langium/lsp';
import { createDefaultModule, createDefaultSharedModule } from 'langium/lsp';
import { inject }                                          from 'langium';
import { L2GeneratedModule, L2GeneratedSharedModule }     from './generated/module.js';
import { L2Validator, L2ValidationChecks }                from './validator.js';
import { L2ScopeProvider }                                from './scope-provider.js';

export function createL2Services(context: DefaultSharedModuleContext) {
  const shared = inject(
    createDefaultSharedModule(context),
    L2GeneratedSharedModule,
  );
  const L2 = inject(
    createDefaultModule({ shared }),
    L2GeneratedModule,
    {
      validation: { L2Validator: () => new L2Validator() },
      references: { ScopeProvider: (services) => new L2ScopeProvider(services) },
    },
  );
  L2.validation.ValidationRegistry.register(L2ValidationChecks, L2.validation.L2Validator);
  return { shared, L2 };
}

export type L2Services = ReturnType<typeof createL2Services>['L2'];
