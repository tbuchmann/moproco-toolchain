import { Command } from 'commander';
import { resolve } from 'node:path';
import { buildWorkspace, type WorkspaceDiagnostic } from '../workspace.js';

const ICON: Record<WorkspaceDiagnostic['severity'], string> = {
  error:   '✗',
  warning: '⚠',
  info:    'ℹ',
};

export function validateCommand(): Command {
  return new Command('validate')
    .description('Validate spec files against DSL grammars and semantic rules')
    .argument('[path]', 'File or directory to validate (default: cwd)', '.')
    .option('--json', 'Output diagnostics as JSON')
    .action(async (path: string, opts: { json?: boolean }) => {
      const projectRoot = process.cwd();
      const fileFilter  = path === '.' ? undefined : resolve(projectRoot, path);

      const workspace = await buildWorkspace(projectRoot, fileFilter);

      if (workspace.documentUris.length === 0) {
        console.error(`No spec files found${fileFilter ? ` under: ${fileFilter}` : ''}`);
        process.exit(1);
      }

      if (opts.json) {
        console.log(JSON.stringify(workspace.diagnostics, null, 2));
        if (workspace.errorCount > 0) process.exit(1);
        return;
      }

      if (workspace.diagnostics.length === 0) {
        console.log(`✓  ${workspace.documentUris.length} file(s) validated — no issues found`);
        return;
      }

      // Group diagnostics by file and print
      const byFile = new Map<string, WorkspaceDiagnostic[]>();
      for (const d of workspace.diagnostics) {
        (byFile.get(d.file) ?? byFile.set(d.file, []).get(d.file)!).push(d);
      }

      for (const [file, diags] of byFile) {
        console.log(`\n${file}`);
        for (const d of diags) {
          const loc  = `${d.line}:${d.col}`;
          const code = d.code ? ` [${d.code}]` : '';
          console.log(`  ${ICON[d.severity]} ${d.severity}${code}  ${loc.padEnd(8)} ${d.message}`);
        }
      }

      console.log(
        `\n${workspace.errorCount} error(s), ${workspace.warningCount} warning(s)` +
        ` in ${workspace.documentUris.length} file(s)`,
      );

      if (workspace.errorCount > 0) process.exit(1);
    });
}
