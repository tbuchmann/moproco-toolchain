import { Command } from 'commander';
import { JsonTraceabilityStore, defaultStorePath } from '@sdd/traceability';

export function traceCommand(): Command {
  const cmd = new Command('trace').description('Traceability and coverage operations');

  cmd
    .command('show')
    .description('Show tests for a requirement')
    .requiredOption('--req <id>', 'Requirement ID')
    .action(async (opts: { req: string }) => {
      const store   = new JsonTraceabilityStore(defaultStorePath(process.cwd()));
      const register = await store.load();
      const entries  = register.entries.filter(e => e.requirementId === opts.req);
      if (entries.length === 0) {
        console.log(`No trace entries for ${opts.req}`);
        return;
      }
      for (const e of entries) {
        console.log(`  ${e.testId}  ${e.testType.padEnd(18)}  ${e.boundedContext}  ${e.result?.status ?? 'unknown'}`);
      }
    });

  cmd
    .command('coverage')
    .description('Show coverage matrix')
    .option('--format <fmt>', 'Output format: markdown|json', 'markdown')
    .action(async (opts: { format: string }) => {
      const store    = new JsonTraceabilityStore(defaultStorePath(process.cwd()));
      const register = await store.load();
      if (opts.format === 'json') {
        console.log(JSON.stringify(register.entries, null, 2));
      } else {
        console.log('| Requirement | Tests | Covered | All Passing |');
        console.log('|-------------|-------|---------|-------------|');
        const byReq = new Map<string, typeof register.entries>();
        for (const e of register.entries) {
          const list = byReq.get(e.requirementId) ?? [];
          list.push(e);
          byReq.set(e.requirementId, list);
        }
        for (const [req, tests] of byReq) {
          const allPass = tests.every(t => t.result?.status === 'passing');
          console.log(`| ${req} | ${tests.length} | ✓ | ${allPass ? '✓' : '✗'} |`);
        }
      }
    });

  return cmd;
}
