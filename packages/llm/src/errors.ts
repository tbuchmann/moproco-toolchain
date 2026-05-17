export type ProviderName = 'anthropic' | 'openai' | 'ollama';

export class LLMProviderError extends Error {
  constructor(message: string, public readonly provider?: ProviderName) {
    super(message);
    this.name = 'LLMProviderError';
  }
}

export class SchemaValidationError extends Error {
  constructor(
    public readonly validationErrors: string,
    public readonly receivedData: unknown,
    public readonly taskName: string
  ) {
    super(`Schema validation failed for "${taskName}": ${validationErrors}`);
    this.name = 'SchemaValidationError';
  }
}
