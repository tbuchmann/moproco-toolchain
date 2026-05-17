import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createL2Services } from '@sdd/l2';

const { shared } = createL2Services(NodeFileSystem);
startLanguageServer(shared);
