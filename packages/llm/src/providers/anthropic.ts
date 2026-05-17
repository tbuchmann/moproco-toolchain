import Anthropic from '@anthropic-ai/sdk';
import type { LLMClient, LLMConfig, LLMRequest, LLMResponse } from '../client.js';
import { withRetry } from '../retry.js';
import { appendCallLog } from '../logging.js';

export class AnthropicClient implements LLMClient {
  private readonly sdk: Anthropic;
  readonly provider = 'anthropic' as const;
  readonly model: string;
  private readonly config: LLMConfig;

  constructor(config: LLMConfig) {
    this.sdk = new Anthropic({ apiKey: config.anthropic?.apiKey });
    this.model = config.model ?? 'claude-sonnet-4-6';
    this.config = config;
  }

  async generate<T>(request: LLMRequest): Promise<LLMResponse<T>> {
    const start = Date.now();
    let result: LLMResponse<T> | undefined;
    let error: string | undefined;

    try {
      result = await withRetry<T>(
        async (attempt) => {
          const userContent = attempt === 0
            ? request.userPrompt
            : `${request.userPrompt}\n\n[NOTE: Previous attempt violated the schema. Respond with valid JSON only, no explanation.]`;

          const response = await this.sdk.messages.create({
            model:       this.model,
            max_tokens:  request.maxTokens  ?? this.config.maxTokens  ?? 2000,
            temperature: request.temperature ?? this.config.temperature ?? 0.1,
            system:      request.systemPrompt,
            messages:    [{ role: 'user', content: userContent }],
          });

          const text = response.content
            .filter(b => b.type === 'text')
            .map(b => (b as Anthropic.TextBlock).text)
            .join('');

          return {
            text,
            inputTokens:  response.usage.input_tokens,
            outputTokens: response.usage.output_tokens,
          };
        },
        request,
        this.provider,
        this.model,
        { maxRetries: this.config.maxRetries ?? 2, backoffMs: 200 }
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
}
