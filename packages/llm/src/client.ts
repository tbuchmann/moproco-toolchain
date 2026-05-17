import type { ProviderName } from './errors.js';
import { AnthropicClient } from './providers/anthropic.js';
import { OpenAIClient } from './providers/openai.js';
import { OllamaClient } from './providers/ollama.js';
import { LLMProviderError } from './errors.js';

export type { ProviderName };

export interface LLMRequest {
  systemPrompt:  string;
  userPrompt:    string;
  targetSchema:  Record<string, unknown>;
  maxTokens?:    number;
  temperature?:  number;
  taskName:      string;
}

export interface LLMResponse<T = unknown> {
  data:       T;
  rawText:    string;
  tokensUsed: number;
  provider:   ProviderName;
  model:      string;
  attempts:   number;
}

export interface LLMConfig {
  provider:    ProviderName;
  model?:      string;
  maxTokens?:  number;
  temperature?: number;
  maxRetries?: number;
  timeout?:    number;
  anthropic?:  { apiKey?: string };
  openai?:     { apiKey?: string; baseUrl?: string };
  ollama?:     { baseUrl?: string };
}

export interface LLMClient {
  readonly provider: ProviderName;
  readonly model:    string;
  generate<T>(request: LLMRequest): Promise<LLMResponse<T>>;
}

export function createLLMClient(config: LLMConfig): LLMClient {
  switch (config.provider) {
    case 'anthropic': return new AnthropicClient(config);
    case 'openai':    return new OpenAIClient(config);
    case 'ollama':    return new OllamaClient(config);
    default:
      throw new LLMProviderError(`Unknown provider: ${String(config.provider)}`);
  }
}
