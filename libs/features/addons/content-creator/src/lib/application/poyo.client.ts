import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';

export type PoyoChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface PoyoChatMessage {
  role: 'system' | 'user' | 'assistant';
  /** Content parts enable vision requests; plain strings stay valid for text-only calls. */
  content: string | PoyoChatContentPart[];
}

export interface PoyoChatCompletionRequest {
  model: string;
  messages: PoyoChatMessage[];
  temperature?: number;
  max_tokens?: number;
}

interface PoyoChatCompletionData {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

export interface PoyoSubmitRequest {
  model: string;
  callback_url?: string;
  input: Record<string, unknown>;
}

export interface PoyoTaskFile {
  file_url?: string;
  file_type?: string;
  content_type?: string;
  file_name?: string;
  /** Music-series detail/webhook field — normalized into file_url. */
  audio_url?: string;
  video_url?: string;
  image_url?: string;
  audio_id?: string;
  id?: string;
  text?: string;
  lyrics?: string;
  content?: string;
  persona_id?: string;
}

export interface PoyoTaskStatus {
  task_id: string;
  status: 'not_started' | 'running' | 'finished' | 'failed';
  progress?: number;
  files?: PoyoTaskFile[];
  error_message?: string | null;
  credits_amount?: number;
}

export type PoyoStatusKind = 'default' | 'music';

interface PoyoApiResponse<T> {
  code: number;
  data?: T;
  error?: { message?: string; type?: string };
}

interface PoyoUploadResponse {
  success?: boolean;
  code?: number;
  msg?: string;
  data?: {
    file_url?: string;
    download_url?: string;
  };
  detail?: string;
}

const STATUS_MIN_INTERVAL_MS = 2500;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isPoyoRateLimitMessage(message: string): boolean {
  return message.toLowerCase().includes('rate limit');
}

export function parsePoyoRateLimitWaitMs(message: string): number | null {
  const match = message.match(/try again in (\d+)\s*seconds?/i);
  if (!match?.[1]) {
    return null;
  }
  return Number.parseInt(match[1], 10) * 1000;
}

/** Normalize image/video (`file_url`) and music (`audio_url`) result shapes. */
export function normalizePoyoFiles(files: unknown): PoyoTaskFile[] | undefined {
  if (!Array.isArray(files) || files.length === 0) {
    return undefined;
  }

  const normalized: PoyoTaskFile[] = [];
  for (const entry of files) {
    if (!entry || typeof entry !== 'object') {
      continue;
    }
    const file = entry as Record<string, unknown>;
    const audioUrl =
      typeof file['audio_url'] === 'string' ? file['audio_url'] : undefined;
    const videoUrl =
      typeof file['video_url'] === 'string' ? file['video_url'] : undefined;
    const wavUrl =
      typeof file['wav_url'] === 'string' ? file['wav_url'] : undefined;
    const imageUrl =
      typeof file['image_url'] === 'string'
        ? file['image_url']
        : typeof file['cover_url'] === 'string'
          ? file['cover_url']
          : typeof file['cover_image_url'] === 'string'
            ? file['cover_image_url']
            : Array.isArray(file['image_urls']) &&
                typeof file['image_urls'][0] === 'string'
              ? file['image_urls'][0]
              : undefined;
    const audioId =
      typeof file['audio_id'] === 'string'
        ? file['audio_id']
        : typeof file['id'] === 'string'
          ? file['id']
          : undefined;
    const text =
      typeof file['text'] === 'string'
        ? file['text']
        : typeof file['lyrics'] === 'string'
          ? file['lyrics']
          : typeof file['content'] === 'string'
            ? file['content']
            : // Music detail often returns lyrics in `prompt`.
              typeof file['prompt'] === 'string' &&
                (Boolean(audioUrl) || Boolean(wavUrl))
              ? file['prompt']
              : undefined;
    const personaId =
      typeof file['persona_id'] === 'string' ? file['persona_id'] : undefined;
    const fileUrl =
      (typeof file['file_url'] === 'string' && file['file_url']) ||
      audioUrl ||
      wavUrl ||
      videoUrl ||
      imageUrl ||
      undefined;

    // Lyrics / persona results may have no downloadable URL.
    if (!fileUrl && !text && !personaId) {
      continue;
    }

    const explicitType =
      typeof file['file_type'] === 'string' ? file['file_type'] : undefined;
    const fileType =
      explicitType ??
      (imageUrl
        ? 'image'
        : audioUrl || wavUrl
          ? 'audio'
          : videoUrl
            ? 'video'
            : text
              ? 'text'
              : personaId
                ? 'persona'
                : undefined);

    normalized.push({
      file_url: fileUrl,
      file_type: fileType,
      content_type:
        typeof file['content_type'] === 'string'
          ? file['content_type']
          : undefined,
      file_name:
        typeof file['title'] === 'string'
          ? file['title']
          : typeof file['file_name'] === 'string'
            ? file['file_name']
            : undefined,
      audio_url: audioUrl,
      video_url: videoUrl,
      image_url: imageUrl,
      audio_id: audioId,
      text,
      persona_id: personaId,
    });
  }

  return normalized.length > 0 ? normalized : undefined;
}

function extractChatCompletionContent(json: unknown): string | null {
  if (!json || typeof json !== 'object') {
    return null;
  }

  const root = json as Record<string, unknown>;
  const candidates: Record<string, unknown>[] = [root];

  if (root['data'] && typeof root['data'] === 'object') {
    candidates.unshift(root['data'] as Record<string, unknown>);
  }

  for (const candidate of candidates) {
    const choices = candidate['choices'];
    if (!Array.isArray(choices) || choices.length === 0) {
      continue;
    }

    const first = choices[0];
    if (!first || typeof first !== 'object') {
      continue;
    }

    const message = (first as Record<string, unknown>)['message'];
    if (!message || typeof message !== 'object') {
      continue;
    }

    const content = (message as Record<string, unknown>)['content'];
    if (typeof content === 'string' && content.trim()) {
      return content.trim();
    }
  }

  return null;
}

@Injectable()
export class PoyoClient {
  private readonly logger = new Logger(PoyoClient.name);
  private readonly statusPollTimes = new Map<string, number>();

  constructor(private readonly config: ConfigService<EnvConfig, true>) {}

  async submit(
    apiKey: string,
    baseUrl: string,
    payload: PoyoSubmitRequest,
  ): Promise<PoyoTaskStatus> {
    const response = await this.request<PoyoTaskStatus>(
      apiKey,
      baseUrl,
      '/api/generate/submit',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );

    if (!response.data?.task_id) {
      throw new Error('Generation submit response did not include task_id');
    }

    return response.data;
  }

  async getStatus(
    apiKey: string,
    baseUrl: string,
    taskId: string,
    kind: PoyoStatusKind = 'default',
  ): Promise<PoyoTaskStatus> {
    await this.waitForStatusSlot(taskId);

    try {
      const status = await this.fetchStatus(apiKey, baseUrl, taskId, kind);
      this.statusPollTimes.set(taskId, Date.now());
      return status;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Generation status request failed';
      if (!isPoyoRateLimitMessage(message)) {
        throw error;
      }

      const waitMs =
        parsePoyoRateLimitWaitMs(message) ?? STATUS_MIN_INTERVAL_MS;
      this.logger.debug(
        `Provider rate limit for task ${taskId}; retrying in ${waitMs}ms`,
      );
      await sleep(waitMs);
      await this.waitForStatusSlot(taskId);

      const status = await this.fetchStatus(apiKey, baseUrl, taskId, kind);
      this.statusPollTimes.set(taskId, Date.now());
      return status;
    }
  }

  async uploadBase64Image(
    apiKey: string,
    baseUrl: string,
    buffer: Buffer,
    mimeType: string,
    fileName?: string,
  ): Promise<string> {
    const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
    const base64Data = `data:${normalizedMime};base64,${buffer.toString('base64')}`;
    const url = `${baseUrl.replace(/\/$/, '')}/api/common/upload/base64`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        base64_data: base64Data,
        upload_path: 'studio-sources',
        ...(fileName ? { file_name: fileName } : {}),
      }),
    });

    const json = (await response.json()) as PoyoUploadResponse;
    const fileUrl = json.data?.file_url ?? json.data?.download_url;
    if (!response.ok || !fileUrl) {
      const message =
        json.detail ?? json.msg ?? `Image upload failed (${response.status})`;
      this.logger.error(message);
      throw new Error(message);
    }

    return fileUrl;
  }

  async chatComplete(
    apiKey: string,
    baseUrl: string,
    payload: PoyoChatCompletionRequest,
  ): Promise<string> {
    const url = `${baseUrl.replace(/\/$/, '')}/v1/chat/completions`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const json =
      (await response.json()) as PoyoApiResponse<PoyoChatCompletionData> & {
        error?: { message?: string };
        detail?: string;
        choices?: PoyoChatCompletionData['choices'];
      };

    const content = extractChatCompletionContent(json);

    if (!response.ok || !content) {
      const internalMessage =
        json.error?.message ??
        json.detail ??
        `Chat completion failed (${response.status})`;
      this.logger.error(internalMessage);
      throw new Error(internalMessage);
    }

    return content;
  }

  resolveWebhookTask(payload: unknown): PoyoTaskStatus | null {
    if (!payload || typeof payload !== 'object') {
      return null;
    }

    const root = payload as Record<string, unknown>;
    const data =
      root['data'] && typeof root['data'] === 'object'
        ? (root['data'] as Record<string, unknown>)
        : root;

    const taskId = data['task_id'];
    const status = data['status'];
    if (typeof taskId !== 'string' || typeof status !== 'string') {
      return null;
    }

    return {
      task_id: taskId,
      status: status as PoyoTaskStatus['status'],
      progress:
        typeof data['progress'] === 'number' ? data['progress'] : undefined,
      files: normalizePoyoFiles(data['files']),
      error_message:
        typeof data['error_message'] === 'string'
          ? data['error_message']
          : null,
      credits_amount:
        typeof data['credits_amount'] === 'number'
          ? data['credits_amount']
          : undefined,
    };
  }

  private async fetchStatus(
    apiKey: string,
    baseUrl: string,
    taskId: string,
    kind: PoyoStatusKind = 'default',
  ): Promise<PoyoTaskStatus> {
    const path =
      kind === 'music'
        ? `/api/generate/detail/music?task_id=${encodeURIComponent(taskId)}`
        : `/api/generate/status/${encodeURIComponent(taskId)}`;

    const response = await this.request<PoyoTaskStatus>(apiKey, baseUrl, path, {
      method: 'GET',
    });

    if (!response.data?.task_id) {
      throw new Error('Generation status response did not include task data');
    }

    return {
      ...response.data,
      files: normalizePoyoFiles(response.data.files),
    };
  }

  private async waitForStatusSlot(taskId: string) {
    const lastPollAt = this.statusPollTimes.get(taskId) ?? 0;
    const elapsed = Date.now() - lastPollAt;
    if (elapsed < STATUS_MIN_INTERVAL_MS) {
      await sleep(STATUS_MIN_INTERVAL_MS - elapsed);
    }
  }

  private async request<T>(
    apiKey: string,
    baseUrl: string,
    path: string,
    init: RequestInit,
  ): Promise<PoyoApiResponse<T>> {
    const url = `${baseUrl.replace(/\/$/, '')}${path}`;
    const response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });

    const json = (await response.json()) as PoyoApiResponse<T>;
    if (!response.ok || json.code !== 200) {
      const message =
        json.error?.message ??
        `Generation provider error (${response.status}) for ${path}`;
      if (isPoyoRateLimitMessage(message)) {
        this.logger.debug(message);
      } else {
        this.logger.error(message);
      }
      throw new Error(message);
    }

    return json;
  }
}
