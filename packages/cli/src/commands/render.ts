import { Command } from 'commander';
import { resolve, dirname } from 'node:path';
import { NodeFileSystem } from 'langium/node';
import { URI } from 'vscode-uri';
import { createRegistryServices } from '@sdd/languages-registry';
import type { GlobalRegistry, BCRegistry } from '@sdd/languages-registry';

async function parseRegistry<T>(filePath: string): Promise<T | null> {
  const { shared } = createRegistryServices(NodeFileSystem);
  const uri = URI.file(filePath);
  const doc = shared.workspace.LangiumDocuments.getOrCreateDocument(uri);
  await shared.workspace.DocumentBuilder.build([doc], { validation: true });

  if (doc.diagnostics?.some(d => d.severity === 1)) {
    for (const d of doc.diagnostics ?? []) {
      if (d.severity === 1) console.error(`  ✗ ${d.message} (${d.range.start.line + 1}:${d.range.start.character + 1})`);
    }
    return null;
  }
  return doc.parseResult.value as T;
}

export function renderCommand(): Command {
  return new Command('render')
    .description('Describe or execute renderer pipelines defined in the registry')
    .requiredOption('--registry <file>', 'Path to global .global.registry file')
    .option('--bc <name>',              'Limit output to one bounded context')
    .option('--dry-run',                'Show what would run without executing', false)
    .action(async (opts: { registry: string; bc?: string; dryRun: boolean }) => {
      const registryPath = resolve(process.cwd(), opts.registry);
      const registryDir  = dirname(registryPath);

      console.log(`Loading registry: ${registryPath}`);
      const global = await parseRegistry<GlobalRegistry>(registryPath);
      if (!global) {
        console.error('Registry has errors — aborting.');
        process.exit(1);
      }

      const bcDecls = global.boundedContexts?.declarations ?? [];
      const targets = opts.bc
        ? bcDecls.filter(d => d.name === opts.bc)
        : bcDecls;

      if (targets.length === 0) {
        console.error(opts.bc ? `Bounded context '${opts.bc}' not declared in registry.` : 'Registry declares no bounded contexts.');
        process.exit(1);
      }

      console.log(`\nRenderer types: ${(global.rendererTypes?.types ?? []).map(t => t.name).join(', ') || '(none)'}`);
      console.log(`Bounded contexts: ${bcDecls.map(d => d.name).join(', ')}\n`);

      for (const decl of targets) {
        const bcRegistryPath = resolve(registryDir, `${decl.name}.bc.registry`);
        const bc = await parseRegistry<BCRegistry>(bcRegistryPath);
        if (!bc) {
          console.error(`  Could not load BC registry: ${bcRegistryPath}`);
          continue;
        }

        console.log(`[${decl.name}]`);
        for (const pipeline of bc.pipelines ?? []) {
          const steps = (pipeline.steps ?? []).map((s: { ref?: string; inlineRenderer?: { name?: string } }) =>
            s.ref ?? s.inlineRenderer?.name ?? '?'
          );
          console.log(`  pipeline ${pipeline.name}: ${steps.join(' → ')}`);
        }

        if (!opts.dryRun) {
          console.log(`  (pass --dry-run to preview; renderer plugin execution not yet implemented)`);
        }
      }
    });
}
