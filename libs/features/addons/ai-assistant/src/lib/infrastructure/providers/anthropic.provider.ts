import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import type {
  AiCompletionOptions,
  AiCompletionResult,
  AiProviderInterface,
} from '../../domain/ai.types';

@Injectable()
export class AnthropicProvider implements AiProviderInterface {
  readonly id = 'anthropic' as const;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {}

  isConfigured(): boolean {
    return Boolean(this.config.get('ANTHROPIC_API_KEY', { infer: true }));
  }

  async complete(options: AiCompletionOptions): Promise<AiCompletionResult> {
    const apiKey = this.config.get('ANTHROPIC_API_KEY', { infer: true });
    if (!apiKey) {
      throw new Error('Anthropic API key is not configured');
    }

    const systemMessages = options.messages.filter((m) => m.role === 'system');
    const nonSystemMessages = options.messages.filter(
      (m) => m.role !== 'system',
    );

    const body: Record<string, unknown> = {
      model: options.model,
      max_tokens: options.maxTokens ?? 4096,
      system: systemMessages.map((m) => m.content).join('\n\n') || undefined,
      messages: nonSystemMessages.map((message) => {
        if (message.role !== 'assistant' && message.images?.length) {
          return {
            role: 'user' as const,
            content: [
              ...message.images.map((image) => ({
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: image.mimeType,
                  data: image.dataBase64,
                },
              })),
              {
                type: 'text',
                text: message.content || 'Describe this property.',
              },
            ],
          };
        }

        return {
          role: message.role === 'assistant' ? 'assistant' : 'user',
          content: message.content,
        };
      }),
      temperature: options.temperature ?? 0.2,
    };

    if (options.tools?.length) {
      body.tools = options.tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        input_schema: tool.parameters,
      }));
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `Anthropic request failed (${response.status}): ${errorBody}`,
      );
    }

    const payload = (await response.json()) as {
      content: Array<
        | { type: 'text'; text: string }
        | {
            type: 'tool_use';
            id: string;
            name: string;
            input: Record<string, unknown>;
          }
      >;
      usage?: { input_tokens?: number; output_tokens?: number };
      stop_reason?: string | null;
    };

    const textParts = payload.content
      .filter(
        (part): part is { type: 'text'; text: string } => part.type === 'text',
      )
      .map((part) => part.text)
      .join('\n');

    const toolCalls = payload.content
      .filter(
        (
          part,
        ): part is {
          type: 'tool_use';
          id: string;
          name: string;
          input: Record<string, unknown>;
        } => part.type === 'tool_use',
      )
      .map((part) => ({
        id: part.id,
        name: part.name,
        arguments: part.input ?? {},
      }));

    const promptTokens = payload.usage?.input_tokens ?? 0;
    const completionTokens = payload.usage?.output_tokens ?? 0;

    return {
      content: textParts,
      toolCalls,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
      },
      finishReason: payload.stop_reason ?? null,
    };
  }
}
