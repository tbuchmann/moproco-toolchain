import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createL1Services } from '@sdd/l1';

const { shared } = createL1Services(NodeFileSystem);
startLanguageServer(shared);
