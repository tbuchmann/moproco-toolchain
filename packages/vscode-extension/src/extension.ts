import * as vscode from 'vscode';
import { LanguageClient, TransportKind, type LanguageClientOptions, type ServerOptions } from 'vscode-languageclient/node';

const clients: LanguageClient[] = [];

interface LanguageServerConfig {
  id:               string;
  name:             string;
  serverModule:     string;
  documentSelector: { scheme: string; pattern: string }[];
}

function startLanguageServer(
  context: vscode.ExtensionContext,
  cfg: LanguageServerConfig
): LanguageClient {
  const serverOptions: ServerOptions = {
    run:   { module: cfg.serverModule, transport: TransportKind.ipc },
    debug: { module: cfg.serverModule, transport: TransportKind.ipc,
             options: { execArgv: ['--nolazy', '--inspect=6009'] } },
  };
  const clientOptions: LanguageClientOptions = {
    documentSelector: cfg.documentSelector,
  };
  const client = new LanguageClient(cfg.id, cfg.name, serverOptions, clientOptions);
  context.subscriptions.push(client);
  void client.start();
  return client;
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  // One language server per DSL — Langium generates each server module.
  // Server modules are wired in after `pnpm langium:generate` in each language package.
  const servers: LanguageServerConfig[] = [
    { id: 'sdd-l1', name: 'SDD L1 Stakeholder', serverModule: context.asAbsolutePath('dist/language-servers/l1-server.js'), documentSelector: [{ scheme: 'file', pattern: '**/*.l1.spec' }] },
    { id: 'sdd-l2', name: 'SDD L2 Requirements', serverModule: context.asAbsolutePath('dist/language-servers/l2-server.js'), documentSelector: [{ scheme: 'file', pattern: '**/*.l2.spec' }] },
    { id: 'sdd-l3', name: 'SDD L3 Domain Model', serverModule: context.asAbsolutePath('dist/language-servers/l3-server.js'), documentSelector: [{ scheme: 'file', pattern: '**/*.l3.spec' }] },
    { id: 'sdd-l4', name: 'SDD L4 Architecture', serverModule: context.asAbsolutePath('dist/language-servers/l4-server.js'), documentSelector: [{ scheme: 'file', pattern: '**/*.l4.spec' }] },
    { id: 'sdd-l5', name: 'SDD L5 Contracts', serverModule: context.asAbsolutePath('dist/language-servers/l5-server.js'), documentSelector: [{ scheme: 'file', pattern: '**/*.l5.spec' }] },
    { id: 'sdd-registry', name: 'SDD Registry', serverModule: context.asAbsolutePath('dist/language-servers/registry-server.js'), documentSelector: [{ scheme: 'file', pattern: '**/*.{global,bc}.registry' }] },
  ];

  for (const cfg of servers) clients.push(startLanguageServer(context, cfg));

  context.subscriptions.push(
    vscode.commands.registerCommand('sdd.render',          () => void runCli('render')),
    vscode.commands.registerCommand('sdd.validate',        () => void runCli('validate')),
    vscode.commands.registerCommand('sdd.coverage',        () => void runCli('coverage')),
    vscode.commands.registerCommand('sdd.previewMarkdown', () => void runCli('preview-markdown')),
  );
}

export async function deactivate(): Promise<void> {
  await Promise.all(clients.map(c => c.stop()));
}

function runCli(command: string): void {
  const terminal = vscode.window.createTerminal('SDD');
  terminal.sendText(`sdd ${command}`);
  terminal.show();
}
