import type { LLMClient, LLMConfig, LLMRequest, LLMResponse } from '../client.js';
import { withRetry } from '../retry.js';
import { appendCallLog } from '../logging.js';
import { LLMProviderError } from '../errors.js';

interface OllamaGenerateResponse {
  response:   string;
  eval_count?: number;
}

interface OllamaTagsResponse {
  models: { name: string; details: { parameter_size: string } }[];
}

export type TaskComplexity = 'low' | 'medium' | 'high';

export interface CapabilityWarning {
  level:   'warning';
  message: string;
}

export class OllamaClient implements LLMClient {
  private readonly baseUrl: string;
  readonly provider = 'ollama' as const;
  readonly model: string;
  private readonly config: LLMConfig;

  constructor(config: LLMConfig) {
    this.baseUrl = config.ollama?.baseUrl ?? 'http://localhost:11434';
    this.model   = config.model ?? 'llama3.2';
    this.config  = config;
  }

  async generate<T>(request: LLMRequest): Promise<LLMResponse<T>> {
    await this.checkAvailability();

    const start = Date.now();
    let result: LLMResponse<T> | undefined;
    let error: string | undefined;

    try {
      result = await withRetry<T>(
        async () => {
          const response = await fetch(`${this.baseUrl}/api/generate`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model:  this.model,
              prompt: this.buildPrompt(request),
              format: 'json',
              stream: false,
              options: {
                temperature: request.temperature ?? this.config.temperature ?? 0.1,
                num_predict: request.maxTokens   ?? this.config.maxTokens   ?? 2000,
              },
            }),
          });

          if (!response.ok) {
            throw new LLMProviderError(`Ollama HTTP ${response.status}`, this.provider);
          }

          const body = await response.json() as OllamaGenerateResponse;
          return {
            text:         body.response,
            inputTokens:  0,
            outputTokens: body.eval_count ?? 0,
          };
        },
        request,
        this.provider,
        this.model,
        { maxRetries: this.config.maxRetries ?? 3, backoffMs: 500 }
      );
      return result;
    } catch (err) {
      error = (err as Error).message;
      throw err;
    } finally {
      await appendCallLog({
        timestamp:  new Date().toISOString(),
        taskName:   request.taskName,
        provider:   this.provider,
        model:      this.model,
        attempts:   result?.attempts ?? 0,
        tokensUsed: result?.tokensUsed ?? 0,
        durationMs: Date.now() - start,
        success:    result !== undefined,
        error,
      });
    }
  }

  async listAvailableModels(): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/api/tags`);
    const body = await response.json() as OllamaTagsResponse;
    return body.models.map(m => m.name);
  }

  async checkModelCapability(task: TaskComplexity): Promise<CapabilityWarning | null> {
    const response = await fetch(`${this.baseUrl}/api/show`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: this.model }),
    });
    if (!response.ok) return null;

    const body = await response.json() as { details?: { parameter_size?: string } };
    const paramCount = extractParamCount(body.details?.parameter_size ?? '');
    if (paramCount === null) return null;

    if (task === 'high' && paramCount < 70) {
      return { level: 'warning', message: `Model ${this.model} (${paramCount}B) may be insufficient for high-complexity tasks. Recommended: ≥70B` };
    }
    if (task === 'medium' && paramCount < 13) {
      return { level: 'warning', message: `Model ${this.model} (${paramCount}B) may struggle with structured JSON output. Recommended: ≥13B` };
    }
    return null;
  }

  private async checkAvailability(): Promise<void> {
    try {
      await fetch(`${this.baseUrl}/api/tags`, { method: 'GET' });
    } catch {
      throw new LLMProviderError(
        `Ollama not reachable at ${this.baseUrl}. Is the service running?`,
        this.provider
      );
    }
  }

  private buildPrompt(request: LLMRequest): string {
    return `SYSTEM: ${request.systemPrompt}\n\nUSER: ${request.userPrompt}\n\nRespond with valid JSON only. No explanatory text.`;
  }
}

function extractParamCount(paramSize: string): number | null {
  const match = /(\d+(?:\.\d+)?)\s*[Bb]/.exec(paramSize);
  return match ? parseFloat(match[1]) : null;
}
