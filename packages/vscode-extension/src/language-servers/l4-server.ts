import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createL4Services } from '@sdd/l4';

const { shared } = createL4Services(NodeFileSystem);
startLanguageServer(shared);
