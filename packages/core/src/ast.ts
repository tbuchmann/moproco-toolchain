export interface SourceLocation {
  file: string;
  line: number;
  col:  number;
}

export interface ASTNode {
  kind: string;
  loc?: SourceLocation;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  severity: DiagnosticSeverity;
  code:     string;
  message:  string;
  loc?:     SourceLocation;
}

export interface ValidationResult {
  valid:       boolean;
  diagnostics: Diagnostic[];
}
