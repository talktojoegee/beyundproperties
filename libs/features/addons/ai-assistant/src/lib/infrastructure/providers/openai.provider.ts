import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import type {
  AiCompletionOptions,
  AiCompletionResult,
  AiProviderInterface,
} from '../../domain/ai.types';

@Injectable()
export class OpenAiProvider implements AiProviderInterface {
  readonly id = 'openai' as const;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {}

  isConfigured(): boolean {
    return Boolean(this.getApiKey());
  }

  async complete(options: AiCompletionOptions): Promise<AiCompletionResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('OpenAI API key is not configured');
    }

    const body: Record<string, unknown> = {
      model: options.model,
      messages: options.messages.map((message) => {
        if (message.role === 'assistant' && message.toolCalls?.length) {
          return {
            role: 'assistant',
            content: message.content || null,
            tool_calls: message.toolCalls.map((call) => ({
              id: call.id,
              type: 'function',
              function: {
                name: call.name,
                arguments: JSON.stringify(call.arguments),
              },
            })),
          };
        }

        if (message.role === 'user' && message.images?.length) {
          return {
            role: 'user',
            content: [
              ...(message.content.trim()
                ? [{ type: 'text', text: message.content }]
                : []),
              ...message.images.map((image) => ({
                type: 'image_url',
                image_url: {
                  url: `data:${image.mimeType};base64,${image.dataBase64}`,
                },
              })),
            ],
          };
        }

        return {
          role: message.role,
          content: message.content,
          ...(message.toolCallId ? { tool_call_id: message.toolCallId } : {}),
          ...(message.name ? { name: message.name } : {}),
        };
      }),
      temperature: options.temperature ?? 0.2,
      max_tokens: options.maxTokens ?? 4096,
    };

    if (options.tools?.length) {
      body.tools = options.tools.map((tool) => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters,
        },
      }));
      body.tool_choice = 'auto';
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `OpenAI request failed (${response.status}): ${errorBody}`,
      );
    }

    const payload = (await response.json()) as {
      choices: Array<{
        finish_reason: string | null;
        message: {
          content: string | null;
          tool_calls?: Array<{
            id: string;
            function: { name: string; arguments: string };
          }>;
        };
      }>;
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
      };
    };

    const choice = payload.choices[0];
    const toolCalls =
      choice?.message.tool_calls?.map((call) => ({
        id: call.id,
        name: call.function.name,
        arguments: safeParseJson(call.function.arguments),
      })) ?? [];

    return {
      content: choice?.message.content ?? '',
      toolCalls,
      usage: {
        promptTokens: payload.usage?.prompt_tokens ?? 0,
        completionTokens: payload.usage?.completion_tokens ?? 0,
        totalTokens: payload.usage?.total_tokens ?? 0,
      },
      finishReason: choice?.finish_reason ?? null,
    };
  }

  private getApiKey(): string | undefined {
    const apiKey = this.config.get('OPENAI_API_KEY', { infer: true });
    return typeof apiKey === 'string' && apiKey.trim()
      ? apiKey.trim()
      : undefined;
  }
}

function safeParseJson(value: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
