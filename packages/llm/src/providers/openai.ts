import OpenAI from 'openai';
import type { LLMClient, LLMConfig, LLMRequest, LLMResponse } from '../client.js';
import { withRetry } from '../retry.js';
import { appendCallLog } from '../logging.js';

export class OpenAIClient implements LLMClient {
  private readonly sdk: OpenAI;
  readonly provider = 'openai' as const;
  readonly model: string;
  private readonly config: LLMConfig;

  constructor(config: LLMConfig) {
    this.sdk = new OpenAI({
      apiKey:  config.openai?.apiKey,
      baseURL: config.openai?.baseUrl,
    });
    this.model = config.model ?? 'gpt-4o';
    this.config = config;
  }

  async generate<T>(request: LLMRequest): Promise<LLMResponse<T>> {
    const start = Date.now();
    let result: LLMResponse<T> | undefined;
    let error: string | undefined;

    try {
      result = await withRetry<T>(
        async () => {
          const response = await this.sdk.chat.completions.create({
            model:           this.model,
            max_tokens:      request.maxTokens  ?? this.config.maxTokens  ?? 2000,
            temperature:     request.temperature ?? this.config.temperature ?? 0.1,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: request.systemPrompt },
              { role: 'user',   content: request.userPrompt   },
            ],
          });

          return {
            text:         response.choices[0].message.content ?? '',
            inputTokens:  response.usage?.prompt_tokens     ?? 0,
            outputTokens: response.usage?.completion_tokens ?? 0,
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
