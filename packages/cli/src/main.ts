#!/usr/bin/env node
import { Command } from 'commander';
import { validateCommand }   from './commands/validate.js';
import { transformCommand }  from './commands/transform.js';
import { renderCommand }     from './commands/render.js';
import { traceCommand }      from './commands/trace.js';

const program = new Command();

program
  .name('sdd')
  .description('Spec-Driven Development toolchain CLI')
  .version('0.0.1');

program.addCommand(validateCommand());
program.addCommand(transformCommand());
program.addCommand(renderCommand());
program.addCommand(traceCommand());

program.parseAsync(process.argv).catch((err: unknown) => {
  console.error((err as Error).message);
  process.exit(5);
});
