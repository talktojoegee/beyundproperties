import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PoyoClient,
  type PoyoChatMessage,
  type PoyoTaskStatus,
} from '../../application/poyo.client';

const DEFAULT_BASE_URL = 'https://api.poyo.ai';
const DEFAULT_TEXT_MODEL = 'claude-sonnet-4-6';
const DEFAULT_IMAGE_MODEL = 'gpt-image-2';
const DEFAULT_CHAT_TIMEOUT_MS = 20_000;

export interface PoyoThumbnailChatRequest {
  system: string;
  messages: PoyoChatMessage[];
  maxTokens: number;
  model?: string;
  temperature?: number;
  timeoutMs?: number;
}

/**
 * Single access point to PoYo for the YouTube Thumbnail pipeline:
 * Claude reasoning/vision over `/v1/chat/completions` and image rendering
 * over the generation task queue.
 */
@Injectable()
export class PoyoThumbnailGateway {
  private readonly logger = new Logger(PoyoThumbnailGateway.name);

  constructor(
    private readonly config: ConfigService,
    private readonly poyo: PoyoClient,
  ) {
    if (!this.apiKey) {
      this.logger.error(
        'POYO_API_KEY is not configured — YouTube thumbnail generation will fail',
      );
    }
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  /** Claude model used for the Director, headline assistant and QA reasoning. */
  get textModel(): string {
    return (
      this.config.get<string>('POYO_ANTHROPIC_MODEL')?.trim() ||
      DEFAULT_TEXT_MODEL
    );
  }

  /** Claude model used for visible-text verification (vision). */
  get visionModel(): string {
    return (
      this.config.get<string>('POYO_ANTHROPIC_VISION_MODEL')?.trim() ||
      this.textModel
    );
  }

  /** Map the internal `openai/gpt-image-2[/edit]` route to a PoYo model id. */
  resolveImageModel(endpoint: string): string {
    const base =
      this.config.get<string>('POYO_THUMBNAIL_IMAGE_MODEL')?.trim() ||
      DEFAULT_IMAGE_MODEL;
    const normalized = base.endsWith('-edit') ? base.slice(0, -5) : base;
    return endpoint.endsWith('/edit') ? `${normalized}-edit` : normalized;
  }

  async chat(request: PoyoThumbnailChatRequest): Promise<string> {
    const { apiKey, baseUrl } = this.requireCredentials();
    const timeoutMs = request.timeoutMs ?? DEFAULT_CHAT_TIMEOUT_MS;

    // Hard race: the PoYo fetch has no deadline of its own and gateways drop at 30–60s.
    return Promise.race([
      this.poyo.chatComplete(apiKey, baseUrl, {
        model: request.model ?? this.textModel,
        max_tokens: request.maxTokens,
        ...(request.temperature != null
          ? { temperature: request.temperature }
          : {}),
        messages: [
          { role: 'system', content: request.system },
          ...request.messages,
        ],
      }),
      new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`PoYo chat timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  }

  async submitImage(
    model: string,
    input: Record<string, unknown>,
  ): Promise<PoyoTaskStatus> {
    const { apiKey, baseUrl } = this.requireCredentials();
    return this.poyo.submit(apiKey, baseUrl, { model, input });
  }

  async getTask(taskId: string): Promise<PoyoTaskStatus> {
    const { apiKey, baseUrl } = this.requireCredentials();
    return this.poyo.getStatus(apiKey, baseUrl, taskId, 'default');
  }

  private get apiKey(): string {
    return this.config.get<string>('POYO_API_KEY')?.trim() ?? '';
  }

  private requireCredentials(): { apiKey: string; baseUrl: string } {
    const apiKey = this.apiKey;
    if (!apiKey) {
      throw new Error(
        '[YouTubeThumbnail] POYO_API_KEY is not configured on the server. Contact support.',
      );
    }
    const baseUrl =
      this.config.get<string>('POYO_API_BASE_URL')?.trim() || DEFAULT_BASE_URL;
    return { apiKey, baseUrl };
  }
}
