import { startLanguageServer } from 'langium/lsp';
import { NodeFileSystem } from 'langium/node';
import { createRegistryServices } from '@sdd/languages-registry';

const { shared } = createRegistryServices(NodeFileSystem);
startLanguageServer(shared);
