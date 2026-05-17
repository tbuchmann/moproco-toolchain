import type { ValidationAcceptor, ValidationChecks } from 'langium';
import type {
  RegistryAstType, GlobalRegistry, BCRegistry,
} from './generated/ast.js';

export class RegistryValidator {

  // [REG-VAL-01] Unique renderer type names in global registry
  checkUniqueRendererTypes(global: GlobalRegistry, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const rt of global.rendererTypes?.types ?? []) {
      if (seen.has(rt.name)) {
        accept('error', `Duplicate renderer type: ${rt.name}`, {
          node: rt, property: 'name', code: 'REG-VAL-01',
        });
      }
      seen.add(rt.name);
    }
  }

  // [REG-VAL-02] Unique sealed rule keys in global registry
  checkUniqueSealedRules(global: GlobalRegistry, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const rule of global.sealedRules?.rules ?? []) {
      if (seen.has(rule.key)) {
        accept('error', `Duplicate sealed rule: ${rule.key}`, {
          node: rule, property: 'key', code: 'REG-VAL-02',
        });
      }
      seen.add(rule.key);
    }
  }

  // [REG-VAL-03] Unique BC declaration names in global registry
  checkUniqueBCDeclarationNames(global: GlobalRegistry, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const bc of global.boundedContexts?.declarations ?? []) {
      if (seen.has(bc.name)) {
        accept('error', `Duplicate bounded-context declaration: ${bc.name}`, {
          node: bc, property: 'name', code: 'REG-VAL-03',
        });
      }
      seen.add(bc.name);
    }
  }

  // [REG-VAL-04] Unique renderer instance names within a BC registry
  checkUniqueRendererInstances(bc: BCRegistry, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const inst of bc.renderers ?? []) {
      if (seen.has(inst.name)) {
        accept('error', `Duplicate renderer instance: ${inst.name}`, {
          node: inst, property: 'name', code: 'REG-VAL-04',
        });
      }
      seen.add(inst.name);
    }
  }

  // [REG-VAL-05] Unique pipeline names within a BC registry
  checkUniquePipelineNames(bc: BCRegistry, accept: ValidationAcceptor): void {
    const seen = new Set<string>();
    for (const pipeline of bc.pipelines ?? []) {
      if (seen.has(pipeline.name)) {
        accept('error', `Duplicate pipeline name: ${pipeline.name}`, {
          node: pipeline, property: 'name', code: 'REG-VAL-05',
        });
      }
      seen.add(pipeline.name);
    }
  }

  // [REG-VAL-06] Pipeline must have at least one step
  checkPipelineNotEmpty(bc: BCRegistry, accept: ValidationAcceptor): void {
    for (const pipeline of bc.pipelines ?? []) {
      if (!pipeline.steps || pipeline.steps.length === 0) {
        accept('error', `Pipeline '${pipeline.name}' must have at least one step`, {
          node: pipeline, property: 'name', code: 'REG-VAL-06',
        });
      }
    }
  }

  // [REG-VAL-07] Global registry must declare at least one renderer type
  checkGlobalHasRendererTypes(global: GlobalRegistry, accept: ValidationAcceptor): void {
    if (!global.rendererTypes?.types || global.rendererTypes.types.length === 0) {
      accept('warning', 'global registry declares no renderer_types', {
        node: global, code: 'REG-VAL-07',
      });
    }
  }

  // [REG-VAL-08] Renderer instance must specify a type
  checkRendererInstanceType(bc: BCRegistry, accept: ValidationAcceptor): void {
    for (const inst of bc.renderers ?? []) {
      if (!inst.type) {
        accept('error', `Renderer instance '${inst.name}' must specify a type`, {
          node: inst, property: 'name', code: 'REG-VAL-08',
        });
      }
    }
  }
}

export const RegistryValidationChecks: ValidationChecks<RegistryAstType> = {
  GlobalRegistry: [
    (n, a) => new RegistryValidator().checkUniqueRendererTypes(n, a),
    (n, a) => new RegistryValidator().checkUniqueSealedRules(n, a),
    (n, a) => new RegistryValidator().checkUniqueBCDeclarationNames(n, a),
    (n, a) => new RegistryValidator().checkGlobalHasRendererTypes(n, a),
  ],
  BCRegistry: [
    (n, a) => new RegistryValidator().checkUniqueRendererInstances(n, a),
    (n, a) => new RegistryValidator().checkUniquePipelineNames(n, a),
    (n, a) => new RegistryValidator().checkPipelineNotEmpty(n, a),
    (n, a) => new RegistryValidator().checkRendererInstanceType(n, a),
  ],
};
