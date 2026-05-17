import type { Diagnostic } from './ast.js';

export class SDDError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'SDDError';
  }
}

export class ValidationError extends SDDError {
  constructor(
    public readonly diagnostics: Diagnostic[],
    message = 'Validation failed'
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class TransformError extends SDDError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TransformError';
  }
}

export class RegistryError extends SDDError {
  constructor(message: string) {
    super(message);
    this.name = 'RegistryError';
  }
}
