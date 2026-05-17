import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createL5Services } from '@sdd/l5';

const { shared } = createL5Services(NodeFileSystem);
startLanguageServer(shared);
