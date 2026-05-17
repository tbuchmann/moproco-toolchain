import { Command } from 'commander';
import { createLLMClient } from '@sdd/llm';
import { readSddRc } from '../config.js';

const VALID_LAYERS = new Set(['l1', 'l2', 'l3', 'l4', 'l5']);

export function transformCommand(): Command {
  return new Command('transform')
    .description('Transform between DSL layers (LLM-assisted)')
    .requiredOption('--from <layer>',   'Source layer (l1|l2|l3|l4|l5)')
    .requiredOption('--to <layer>',     'Target layer (l2|l3|l4|l5)')
    .requiredOption('--input <file>',   'Input spec file')
    .requiredOption('--output <file>',  'Output spec file')
    .option('--llm',                    'Enable LLM-assisted transformation (default)')
    .option('--no-llm',                 'Disable LLM (deterministic only)')
    .option('--llm-provider <name>',    'Override LLM provider')
    .option('--llm-model <name>',       'Override LLM model')
    .option('--llm-base-url <url>',     'Override Ollama/OpenAI base URL')
    .action(async (opts: Record<string, string | boolean>) => {
      const from = String(opts['from']).toLowerCase();
      const to   = String(opts['to']).toLowerCase();

      if (!VALID_LAYERS.has(from)) { console.error(`Unknown source layer: ${from}`); process.exit(1); }
      if (!VALID_LAYERS.has(to))   { console.error(`Unknown target layer: ${to}`);   process.exit(1); }
      if (from >= to)               { console.error(`--from must be an earlier layer than --to`); process.exit(1); }

      if (opts['llm'] !== false) {
        const rc = await readSddRc(process.cwd());
        const _client = createLLMClient({
          provider: (String(opts['llmProvider'] ?? rc.llm?.provider ?? 'anthropic')) as 'anthropic' | 'openai' | 'ollama',
          model:    String(opts['llmModel'] ?? rc.llm?.model ?? ''),
        });
        // Layer-specific transformation schemas and prompts are not yet implemented.
        // Each (from, to) pair needs a JSON Schema for the output and a prompt template.
        console.error(`LLM transform ${from} → ${to}: transformer schemas not yet implemented.`);
        console.error(`Configure your schema in packages/cli/src/transforms/${from}-to-${to}.ts`);
        process.exit(2);
      }

      console.error(`Deterministic transform ${from} → ${to}: not yet implemented.`);
      process.exit(2);
    });
}
