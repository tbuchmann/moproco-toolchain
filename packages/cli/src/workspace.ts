import { glob } from 'glob';
import { URI } from 'vscode-uri';
import { resolve, relative } from 'node:path';
import { NodeFileSystem } from 'langium/node';
import type { LangiumSharedServices } from 'langium/lsp';
import { createL1Services } from '@sdd/l1';
import { createL2Services } from '@sdd/l2';
import { createL3Services } from '@sdd/l3';
import { createL4Services } from '@sdd/l4';
import { createL5Services } from '@sdd/l5';
import { createRegistryServices } from '@sdd/languages-registry';

export interface WorkspaceDiagnostic {
  file:     string;
  severity: 'error' | 'warning' | 'info';
  line:     number;
  col:      number;
  message:  string;
  code?:    string;
}

export interface SDDWorkspace {
  documentUris: string[];
  diagnostics:  WorkspaceDiagnostic[];
  errorCount:   number;
  warningCount: number;
}

function diagSeverity(s: number | undefined): 'error' | 'warning' | 'info' {
  if (s === 1) return 'error';
  if (s === 2) return 'warning';
  return 'info';
}

const LAYERS: Array<{ patterns: string[]; create: () => { shared: LangiumSharedServices } }> = [
  { patterns: ['**/*.l1.spec'],                              create: () => createL1Services(NodeFileSystem) },
  { patterns: ['**/*.l2.spec'],                              create: () => createL2Services(NodeFileSystem) },
  { patterns: ['**/*.l3.spec'],                              create: () => createL3Services(NodeFileSystem) },
  { patterns: ['**/*.l4.spec'],                              create: () => createL4Services(NodeFileSystem) },
  { patterns: ['**/*.l5.spec'],                              create: () => createL5Services(NodeFileSystem) },
  { patterns: ['**/*.global.registry', '**/*.bc.registry'],  create: () => createRegistryServices(NodeFileSystem) },
];

async function validateLayer(
  patterns: string[],
  shared: LangiumSharedServices,
  projectRoot: string,
  fileFilter?: string,
): Promise<{ uris: string[]; diagnostics: WorkspaceDiagnostic[] }> {
  const allFiles: string[] = [];
  for (const pattern of patterns) {
    const found = await glob(pattern, { cwd: projectRoot, absolute: false });
    allFiles.push(...found);
  }

  const files = fileFilter
    ? allFiles.filter(f => resolve(projectRoot, f).startsWith(fileFilter))
    : allFiles;

  if (files.length === 0) return { uris: [], diagnostics: [] };

  const uris = files.map(f => URI.file(resolve(projectRoot, f)));
  const docs = uris.map(uri => shared.workspace.LangiumDocuments.getOrCreateDocument(uri));
  await shared.workspace.DocumentBuilder.build(docs, { validation: true });

  const diagnostics: WorkspaceDiagnostic[] = [];
  for (const doc of docs) {
    const file = relative(projectRoot, doc.uri.path);
    for (const d of doc.diagnostics ?? []) {
      diagnostics.push({
        file,
        severity: diagSeverity(d.severity),
        line:     d.range.start.line + 1,
        col:      d.range.start.character + 1,
        message:  d.message,
        code:     d.code != null ? String(d.code) : undefined,
      });
    }
  }

  return { uris: uris.map(u => u.toString()), diagnostics };
}

export async function buildWorkspace(projectRoot: string, fileFilter?: string): Promise<SDDWorkspace> {
  const allUris:        string[]                = [];
  const allDiagnostics: WorkspaceDiagnostic[]   = [];

  for (const { patterns, create } of LAYERS) {
    const { shared } = create();
    const { uris, diagnostics } = await validateLayer(patterns, shared, projectRoot, fileFilter);
    allUris.push(...uris);
    allDiagnostics.push(...diagnostics);
  }

  return {
    documentUris: allUris,
    diagnostics:  allDiagnostics,
    errorCount:   allDiagnostics.filter(d => d.severity === 'error').length,
    warningCount: allDiagnostics.filter(d => d.severity === 'warning').length,
  };
}
