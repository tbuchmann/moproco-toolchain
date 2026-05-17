export * from './generated/ast.js';

export { RegistryValidator, RegistryValidationChecks } from './validator.js';
export { RegistryScopeProvider }                       from './scope-provider.js';
export type { RendererPlugin, RenderInput, RenderOutput, GeneratedFile } from './renderer.js';

import type { DefaultSharedModuleContext } from 'langium/lsp';
import { createDefaultModule, createDefaultSharedModule } from 'langium/lsp';
import { inject }                                          from 'langium';
import { RegistryGeneratedModule, RegistryGeneratedSharedModule } from './generated/module.js';
import { RegistryValidator, RegistryValidationChecks }            from './validator.js';
import { RegistryScopeProvider }                                  from './scope-provider.js';

export function createRegistryServices(context: DefaultSharedModuleContext) {
  const shared = inject(
    createDefaultSharedModule(context),
    RegistryGeneratedSharedModule,
  );
  const Registry = inject(
    createDefaultModule({ shared }),
    RegistryGeneratedModule,
    {
      validation: { RegistryValidator: () => new RegistryValidator() },
      references: { ScopeProvider: (services) => new RegistryScopeProvider(services) },
    },
  );
  Registry.validation.ValidationRegistry.register(RegistryValidationChecks, Registry.validation.RegistryValidator);
  return { shared, Registry };
}

export type RegistryServices = ReturnType<typeof createRegistryServices>['Registry'];
