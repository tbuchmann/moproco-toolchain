import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    'extension':                          'src/extension.ts',
    'language-servers/l1-server':         'src/language-servers/l1-server.ts',
    'language-servers/l2-server':         'src/language-servers/l2-server.ts',
    'language-servers/l3-server':         'src/language-servers/l3-server.ts',
    'language-servers/l4-server':         'src/language-servers/l4-server.ts',
    'language-servers/l5-server':         'src/language-servers/l5-server.ts',
    'language-servers/registry-server':   'src/language-servers/registry-server.ts',
  },
  format: ['cjs'],
  clean: true,
  dts: false,
  external: ['vscode'],
});
