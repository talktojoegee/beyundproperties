import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import type {
  AiCompletionOptions,
  AiCompletionResult,
  AiProviderInterface,
} from '../../domain/ai.types';

@Injectable()
export class GoogleAiProvider implements AiProviderInterface {
  readonly id = 'google' as const;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {}

  isConfigured(): boolean {
    return Boolean(this.getApiKey());
  }

  async complete(options: AiCompletionOptions): Promise<AiCompletionResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('Google AI API key is not configured');
    }

    const contents = toGeminiContents(options.messages);

    const systemInstruction = options.messages
      .filter((message) => message.role === 'system')
      .map((message) => message.content)
      .join('\n\n');

    const tools = options.tools?.length
      ? [
          {
            functionDeclarations: options.tools.map((tool) => ({
              name: tool.name,
              description: tool.description,
              parameters: sanitizeGeminiSchema(tool.parameters),
            })),
          },
        ]
      : undefined;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${options.model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: systemInstruction
            ? { parts: [{ text: systemInstruction }] }
            : undefined,
          contents,
          tools,
          generationConfig: {
            temperature: options.temperature ?? 0.2,
            maxOutputTokens: options.maxTokens ?? 4096,
          },
        }),
      },
    );

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `Google AI request failed (${response.status}): ${errorBody}`,
      );
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
            thoughtSignature?: string;
            thought_signature?: string;
            functionCall?: {
              name: string;
              args?: Record<string, unknown>;
              thoughtSignature?: string;
              thought_signature?: string;
            };
          }>;
        };
        finishReason?: string;
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };

    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .map((part) => part.text ?? '')
      .join('\n')
      .trim();
    const toolCalls = parts
      .filter((part) => part.functionCall?.name)
      .map((part, index) => ({
        id: `google-${Date.now()}-${index}`,
        name: part.functionCall!.name,
        arguments: part.functionCall!.args ?? {},
        thoughtSignature: readThoughtSignature(part),
      }));

    return {
      content: text,
      toolCalls,
      usage: {
        promptTokens: payload.usageMetadata?.promptTokenCount ?? 0,
        completionTokens: payload.usageMetadata?.candidatesTokenCount ?? 0,
        totalTokens: payload.usageMetadata?.totalTokenCount ?? 0,
      },
      finishReason: payload.candidates?.[0]?.finishReason ?? null,
    };
  }

  private getApiKey(): string | undefined {
    const apiKey = this.config.get('GOOGLE_AI_API_KEY', { infer: true });
    return typeof apiKey === 'string' && apiKey.trim()
      ? apiKey.trim()
      : undefined;
  }
}

function toGeminiContents(messages: AiCompletionOptions['messages']) {
  const contents: Array<{
    role: 'user' | 'model';
    parts: Record<string, unknown>[];
  }> = [];

  const hasFunctionPart = (parts: Record<string, unknown>[]) =>
    parts.some((part) => 'functionCall' in part || 'functionResponse' in part);

  const push = (role: 'user' | 'model', parts: Record<string, unknown>[]) => {
    if (!parts.length) {
      return;
    }
    const last = contents[contents.length - 1];
    if (
      last?.role === role &&
      !hasFunctionPart(last.parts) &&
      !hasFunctionPart(parts)
    ) {
      last.parts.push(...parts);
      return;
    }
    contents.push({ role, parts });
  };

  for (const message of messages) {
    if (message.role === 'system') {
      continue;
    }

    if (message.role === 'assistant') {
      const parts: Record<string, unknown>[] = [];
      if (message.content.trim()) {
        parts.push({ text: message.content });
      }
      let attachedFirstSignature = false;
      for (const call of message.toolCalls ?? []) {
        const part: Record<string, unknown> = {
          functionCall: {
            name: call.name,
            args: call.arguments,
          },
        };
        if (call.thoughtSignature) {
          part.thoughtSignature = call.thoughtSignature;
        } else if (!attachedFirstSignature) {
          part.thoughtSignature = 'skip_thought_signature_validator';
        }
        attachedFirstSignature = true;
        parts.push(part);
      }
      push('model', parts);
      continue;
    }

    if (message.role === 'tool') {
      push('user', [
        {
          functionResponse: {
            name: message.name ?? 'tool',
            response: parseToolResponse(message.content),
          },
        },
      ]);
      continue;
    }

    const parts: Record<string, unknown>[] = [];
    if (message.content.trim()) {
      parts.push({ text: message.content });
    }
    for (const image of message.images ?? []) {
      parts.push({
        inline_data: {
          mime_type: image.mimeType,
          data: image.dataBase64,
        },
      });
    }
    if (parts.length) {
      push('user', parts);
    }
  }

  if (contents[0]?.role === 'model') {
    contents.unshift({
      role: 'user',
      parts: [{ text: 'Continue with the lookup result.' }],
    });
  }

  return contents;
}

function readThoughtSignature(part: {
  thoughtSignature?: string;
  thought_signature?: string;
  functionCall?: {
    thoughtSignature?: string;
    thought_signature?: string;
  };
}): string | undefined {
  const signature =
    part.thoughtSignature ||
    part.thought_signature ||
    part.functionCall?.thoughtSignature ||
    part.functionCall?.thought_signature;
  return signature?.trim() ? signature : undefined;
}

function parseToolResponse(content: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(content) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { result: parsed };
  } catch {
    return { result: content };
  }
}

function sanitizeGeminiSchema(
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...schema };
  delete next.additionalProperties;
  delete next.format;

  const properties = next.properties;
  if (
    properties &&
    typeof properties === 'object' &&
    !Array.isArray(properties)
  ) {
    next.properties = Object.fromEntries(
      Object.entries(properties as Record<string, Record<string, unknown>>).map(
        ([key, value]) => [key, sanitizeGeminiSchema(value)],
      ),
    );
  }

  return next;
}
