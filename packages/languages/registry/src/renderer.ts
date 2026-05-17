// RendererPlugin interface — implemented by packages/renderers/* packages.
// A renderer transforms a parsed SDD AST (any layer) into one or more generated files.

export interface GeneratedFile {
  /** Relative output path, e.g. 'tests/user_login.feature' */
  path:     string;
  content:  string;
  /** MIME type hint, e.g. 'text/plain', 'application/json' */
  mimeType: string;
}

export interface RenderInput<T = unknown> {
  /** The parsed AST root of the source layer document */
  ast:         T;
  /** Absolute path of the source spec file */
  sourceFile:  string;
  /** Resolved .sddrc config */
  config:      Record<string, unknown>;
  /** Whether LLM calls are permitted for this render pass */
  llmEnabled:  boolean;
}

export interface RenderOutput {
  files:        GeneratedFile[];
  /** Human-readable summary of what was generated */
  summary:      string;
  /** Traceability: maps requirement IDs → generated file paths */
  traceLinks:   Record<string, string[]>;
}

export interface RendererPlugin<T = unknown> {
  /** Unique renderer type name, matches the 'type' field in registry DSL */
  readonly type: string;
  /** Supported input layer extension, e.g. '.l2.spec' */
  readonly sourceExtension: string;
  render(input: RenderInput<T>): Promise<RenderOutput>;
}
