import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createL3Services } from '@sdd/l3';

const { shared } = createL3Services(NodeFileSystem);
startLanguageServer(shared);
