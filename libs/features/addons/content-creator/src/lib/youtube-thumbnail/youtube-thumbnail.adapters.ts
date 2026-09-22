import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import type { PoyoTaskStatus } from '../application/poyo.client';
import { FileStorageService } from '../host/file-storage.service';
import { CLAUDE_HEADLINE_SUGGESTION_PROMPT } from './director/claude-thumbnail-prompts';
import { PoyoThumbnailGateway } from './poyo/poyo-thumbnail.gateway';
import {
  ThumbnailImageProvider,
  ThumbnailHeadlineService,
  ThumbnailTextCompositor,
  type ThumbnailAspectRatio,
  type ThumbnailOverlayPlan,
  type ThumbnailPromptPlan,
} from './youtube-thumbnail.brain';

/** How long a finished task payload stays reusable so status+result cost one poll. */
const TASK_CACHE_TTL_MS = 60_000;

@Injectable()
export class PoyoYoutubeThumbnailProvider extends ThumbnailImageProvider {
  private readonly logger = new Logger(PoyoYoutubeThumbnailProvider.name);
  private readonly taskCache = new Map<
    string,
    { task: PoyoTaskStatus; fetchedAt: number }
  >();

  constructor(
    private readonly gateway: PoyoThumbnailGateway,
    private readonly config: ConfigService,
  ) {
    super();
  }

  private wrapProviderError(operation: string, error: unknown): Error {
    const detail = error instanceof Error ? error.message : String(error);
    this.logger.warn(`PoYo ${operation} failed: ${detail}`);
    if (detail.startsWith('[YouTubeThumbnail]')) {
      return error instanceof Error ? error : new Error(detail);
    }
    return new Error(`[YouTubeThumbnail] ${detail}`);
  }

  async submit(plan: ThumbnailPromptPlan): Promise<{ requestId: string }> {
    const model = this.gateway.resolveImageModel(plan.endpoint);
    try {
      this.logger.log(
        `Submitting ${model} promptChars=${plan.artworkPrompt.length} ` +
          `hasQuotedText=${/"[^"]{2,}"/.test(plan.artworkPrompt)} ` +
          `imageUrls=${plan.imageUrls.length}`,
      );
      const task = await this.gateway.submitImage(model, {
        prompt: plan.artworkPrompt,
        ...(plan.imageUrls.length ? { image_urls: plan.imageUrls } : {}),
        size: aspectRatioForImageSize(plan.imageSize),
        resolution: this.imageResolution,
        quality: plan.quality,
      });
      this.taskCache.set(task.task_id, { task, fetchedAt: Date.now() });
      return { requestId: task.task_id };
    } catch (error) {
      throw this.wrapProviderError('submit', error);
    }
  }

  async status(
    _endpoint: string,
    requestId: string,
  ): Promise<{
    status: 'IN_QUEUE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
    error?: string;
  }> {
    try {
      const task = await this.loadTask(requestId, { forceRefresh: true });
      return {
        status: normalizeProviderTaskStatus(task.status),
        error: task.error_message ?? undefined,
      };
    } catch (error) {
      throw this.wrapProviderError('status', error);
    }
  }

  async result(_endpoint: string, requestId: string): Promise<string[]> {
    try {
      const task = await this.loadTask(requestId);
      const urls = pickTaskImageUrls(task);
      if (!urls.length) {
        if (task.status !== 'finished') {
          throw new Error(
            '[YouTubeThumbnail] Provider result is not ready yet.',
          );
        }
        this.logger.error(
          `PoYo task ${requestId} finished without image output: ${JSON.stringify(
            {
              status: task.status,
              progress: task.progress,
              files: task.files ?? null,
              error: task.error_message ?? null,
            },
          )}`,
        );
        throw new Error(
          '[YouTubeThumbnail] Provider completed without image output.',
        );
      }
      return urls;
    } catch (error) {
      throw this.wrapProviderError('result', error);
    }
  }

  /**
   * PoYo throttles status reads per task, so `status()` seeds the cache and the
   * immediately following `result()` reuses it instead of paying another poll.
   */
  private async loadTask(
    taskId: string,
    options?: { forceRefresh?: boolean },
  ): Promise<PoyoTaskStatus> {
    const cached = this.taskCache.get(taskId);
    if (
      !options?.forceRefresh &&
      cached &&
      Date.now() - cached.fetchedAt < TASK_CACHE_TTL_MS &&
      (cached.task.files?.length || cached.task.status === 'failed')
    ) {
      return cached.task;
    }

    const task = await this.gateway.getTask(taskId);
    this.taskCache.set(taskId, { task, fetchedAt: Date.now() });
    this.pruneTaskCache();
    return task;
  }

  private pruneTaskCache(): void {
    const cutoff = Date.now() - TASK_CACHE_TTL_MS;
    for (const [taskId, entry] of this.taskCache) {
      if (entry.fetchedAt < cutoff) {
        this.taskCache.delete(taskId);
      }
    }
  }

  /**
   * 1K renders in a few minutes; 2K roughly triples both latency and provider
   * credits for detail the 1280x720 compositor output mostly discards.
   */
  private get imageResolution(): string {
    return (
      this.config.get<string>('POYO_THUMBNAIL_IMAGE_RESOLUTION')?.trim() || '1K'
    );
  }
}

@Injectable()
export class PoyoThumbnailHeadlineService extends ThumbnailHeadlineService {
  private readonly logger = new Logger(PoyoThumbnailHeadlineService.name);

  constructor(private readonly gateway: PoyoThumbnailGateway) {
    super();
  }

  async generate(prompt: string): Promise<string> {
    const batch = await this.suggestMany({
      topic: prompt,
      count: 1,
      intent: 'suggest',
    });
    return batch[0]?.text?.trim() ?? '';
  }

  override async suggestMany(input: {
    topic: string;
    style?: string;
    emotion?: string;
    intent?: 'suggest' | 'refine';
    existingHeadline?: string | null;
    count?: number;
  }): Promise<Array<{ text: string; rationale: string }>> {
    if (!this.gateway.isConfigured()) {
      this.logger.warn(
        'POYO_API_KEY is not configured; using headline fallbacks',
      );
      return [];
    }
    const count = Math.min(Math.max(input.count ?? 4, 1), 6);
    try {
      const raw = (
        await this.gateway.chat({
          system: CLAUDE_HEADLINE_SUGGESTION_PROMPT,
          maxTokens: 1600,
          messages: [
            {
              role: 'user',
              content: JSON.stringify({
                topic: input.topic.trim(),
                style: input.style ?? 'Bold Viral',
                emotion: input.emotion ?? 'Curious',
                count,
                intent: input.intent ?? 'suggest',
                existingHeadline: input.existingHeadline?.trim() || undefined,
              }),
            },
          ],
        })
      ).trim();
      if (!raw) return [];
      const jsonStart = raw.indexOf('{');
      const jsonEnd = raw.lastIndexOf('}');
      const parsed = JSON.parse(
        jsonStart >= 0 && jsonEnd > jsonStart
          ? raw.slice(jsonStart, jsonEnd + 1)
          : raw,
      ) as { suggestions?: Array<{ text?: string; rationale?: string }> };
      const seen = new Set<string>();
      const out: Array<{ text: string; rationale: string }> = [];
      for (const item of parsed.suggestions ?? []) {
        const text = item.text?.trim().replace(/\s+/g, ' ');
        if (!text || text.length > 80) continue;
        const key = text.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ text, rationale: item.rationale?.trim() || '' });
        if (out.length >= count) break;
      }
      return out;
    } catch (error) {
      this.logger.warn(
        `Headline suggestion failed; using fallbacks: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return [];
    }
  }
}

const MAX_PROVIDER_IMAGE_BYTES = 25 * 1024 * 1024;

function aspectRatioForImageSize(size: {
  width: number;
  height: number;
}): string {
  return size.height > size.width ? '9:16' : '16:9';
}

/**
 * PoYo returns explicit `files` entries; trust those before falling back to the
 * heuristic deep scan, which can reject CDN URLs without a file extension.
 */
function pickTaskImageUrls(task: PoyoTaskStatus): string[] {
  const files = task.files ?? [];
  const imageFiles = files.filter(
    (file) => file.file_type !== 'video' && file.file_type !== 'audio',
  );
  const direct = (imageFiles.length ? imageFiles : files)
    .map((file) => file.image_url ?? file.file_url)
    .filter(
      (url): url is string =>
        typeof url === 'string' && /^https?:\/\//i.test(url),
    );
  return direct.length ? [...new Set(direct)] : collectProviderImageUrls(task);
}

export function collectProviderImageUrls(payload: unknown): string[] {
  const urls = new Set<string>();
  const visit = (node: unknown, depth: number) => {
    if (node == null || depth > 8) return;
    if (typeof node === 'string') {
      const trimmed = node.trim();
      if (/^https?:\/\//i.test(trimmed) && isLikelyImageUrl(trimmed)) {
        urls.add(trimmed);
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) visit(item, depth + 1);
      return;
    }
    if (typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    for (const key of ['url', 'file_url', 'image_url', 'download_url']) {
      if (typeof record[key] === 'string') visit(record[key], depth + 1);
    }
    for (const key of [
      'images',
      'image',
      'output',
      'data',
      'file',
      'files',
      'content',
    ]) {
      if (key in record) visit(record[key], depth + 1);
    }
  };
  visit(payload, 0);
  return [...urls];
}

function isLikelyImageUrl(url: string): boolean {
  return (
    /\.(png|jpe?g|webp|gif)(\?|#|$)/i.test(url) ||
    /poyo\.ai|openai\.com|oaidalleapi|blob\.core\.windows\.net/i.test(url)
  );
}

export function normalizeProviderTaskStatus(
  value: unknown,
): 'IN_QUEUE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' {
  const raw = String(value ?? '')
    .toUpperCase()
    .replace(/[\s-]/g, '_');
  if (raw.includes('FAIL') || raw.includes('ERROR')) return 'FAILED';
  if (
    raw.includes('COMPLETE') ||
    raw.includes('FINISH') ||
    raw === 'OK' ||
    raw === 'DONE' ||
    raw === 'SUCCESS'
  ) {
    return 'COMPLETED';
  }
  if (raw.includes('PROGRESS') || raw.includes('RUNNING')) return 'IN_PROGRESS';
  return 'IN_QUEUE';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapHeadline(
  headline: string,
  maxCharacters: number,
  maxLines = 2,
): { lines: string[]; truncated: boolean } {
  const words = headline.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { lines: [], truncated: false };
  const lines: string[] = [];
  for (const word of words) {
    const current = lines.at(-1);
    if (
      !current ||
      (current.length + 1 + word.length > maxCharacters &&
        lines.length < maxLines)
    ) {
      lines.push(word);
    } else if (lines.length < maxLines) {
      lines[lines.length - 1] = `${current} ${word}`;
    } else {
      lines[lines.length - 1] = `${lines[lines.length - 1]} ${word}`;
    }
  }
  const truncated =
    lines.length > maxLines ||
    lines.some((line) => line.length > maxCharacters + 4);
  if (lines.length > maxLines) {
    lines.length = maxLines;
  }
  return { lines, truncated };
}

function buildOverlaySvg(
  width: number,
  height: number,
  overlay: ThumbnailOverlayPlan,
  options?: {
    alignment?: 'left' | 'center' | 'right';
    lineBreaks?: string[];
    usePanel?: boolean;
  },
): { svg: Buffer; truncated: boolean } {
  const portrait = height > width;
  const fontSize = Math.round(
    Math.min(width * (portrait ? 0.078 : 0.062), height * 0.12),
  );
  const wrapped = options?.lineBreaks?.length
    ? { lines: options.lineBreaks.slice(0, 2), truncated: false }
    : wrapHeadline(overlay.headline, portrait ? 14 : 18);
  const lines = wrapped.lines.map((line) => line.toUpperCase());
  const safeX = Math.round(width * (overlay.safeMarginPercent / 100));
  const lineHeight = Math.round(fontSize * 1.08);
  const topY =
    overlay.position === 'top'
      ? Math.round(height * 0.1) + fontSize
      : overlay.position === 'bottom'
        ? Math.round(height * 0.78)
        : Math.round(height * (portrait ? 0.18 : 0.22)) + fontSize;
  const alignment =
    options?.alignment ?? (overlay.position === 'right' ? 'right' : 'left');
  const anchor =
    alignment === 'center' ? 'middle' : alignment === 'right' ? 'end' : 'start';
  const textX =
    alignment === 'center'
      ? Math.round(width / 2)
      : alignment === 'right'
        ? width - safeX
        : safeX;
  const usePanel = options?.usePanel === true;
  const panelWidth = Math.round(width * (portrait ? 0.9 : 0.5));
  const panelHeight = Math.round(lines.length * lineHeight + fontSize * 0.7);
  const panelY = Math.round(topY - fontSize - fontSize * 0.2);
  const panelX =
    alignment === 'right'
      ? width - safeX - panelWidth
      : safeX - Math.round(fontSize * 0.2);

  const tspans = lines
    .map((line, index) => {
      const words = line.split(/\s+/).filter(Boolean);
      if (words.length <= 1 || index !== lines.length - 1) {
        return `<tspan x="${textX}" y="${Math.round(topY + index * lineHeight)}" fill="#fff">${escapeXml(line)}</tspan>`;
      }
      const head = words.slice(0, -1).join(' ');
      const accent = words[words.length - 1]!;
      return `<tspan x="${textX}" y="${Math.round(topY + index * lineHeight)}"><tspan fill="#fff">${escapeXml(head)} </tspan><tspan fill="#F5C542">${escapeXml(accent)}</tspan></tspan>`;
    })
    .join('');

  const panel = usePanel
    ? `<rect x="${Math.max(0, panelX)}" y="${Math.max(0, panelY)}" width="${panelWidth}" height="${panelHeight}" rx="${Math.round(fontSize * 0.12)}" fill="#000" fill-opacity=".28"/>`
    : '';

  const svg = Buffer.from(
    `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="thumbShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="${Math.max(2, Math.round(fontSize * 0.06))}" stdDeviation="${Math.max(2, Math.round(fontSize * 0.08))}" flood-color="#000" flood-opacity="0.85"/>
        </filter>
      </defs>
      ${panel}
      <text text-anchor="${anchor}" font-family="Arial Black, Impact, Helvetica, sans-serif" font-size="${fontSize}" font-weight="900"
        stroke="#0a0a0a" stroke-width="${Math.max(4, Math.round(fontSize * 0.1))}"
        paint-order="stroke fill" letter-spacing="${Math.round(fontSize * 0.01)}"
        filter="url(#thumbShadow)">${tspans}</text>
    </svg>`,
  );
  return { svg, truncated: wrapped.truncated };
}

@Injectable()
export class SharpThumbnailTextCompositor extends ThumbnailTextCompositor {
  constructor(private readonly storage: FileStorageService) {
    super();
  }

  async applyHeadline(params: {
    imageUrl: string;
    overlay?: ThumbnailOverlayPlan;
    aspectRatio: ThumbnailAspectRatio;
    userId: string;
    logoUrl?: string;
    alignment?: 'left' | 'center' | 'right';
    lineBreaks?: string[];
    logoMaxRelativeWidth?: number;
  }): Promise<{
    url: string;
    width: number;
    height: number;
    truncated: boolean;
    logoWithinMaxSize: boolean | null;
    logoWithinSafeZone: boolean | null;
  }> {
    if (!this.storage.isConfigured()) {
      throw new ServiceUnavailableException(
        'Image storage is required to save composited thumbnails.',
      );
    }

    const response = await fetch(params.imageUrl, {
      signal: AbortSignal.timeout(30_000),
      headers: { Accept: 'image/*' },
    });
    if (!response.ok) {
      throw new Error(
        `[YouTubeThumbnail] Unable to retrieve generated artwork (${response.status}).`,
      );
    }
    const contentLength = Number(response.headers.get('content-length') ?? 0);
    if (contentLength > MAX_PROVIDER_IMAGE_BYTES) {
      throw new Error(
        '[YouTubeThumbnail] Generated artwork exceeds the 25 MB limit.',
      );
    }
    const source = Buffer.from(await response.arrayBuffer());
    if (source.length > MAX_PROVIDER_IMAGE_BYTES) {
      throw new Error(
        '[YouTubeThumbnail] Generated artwork exceeds the 25 MB limit.',
      );
    }

    const expected =
      params.aspectRatio === '16:9'
        ? { width: 1280, height: 720 }
        : { width: 1080, height: 1920 };

    const composites: Array<{ input: Buffer; top: number; left: number }> = [];
    let truncated = false;
    if (params.overlay?.headline.trim()) {
      const overlay = buildOverlaySvg(
        expected.width,
        expected.height,
        params.overlay,
        {
          alignment: params.alignment,
          lineBreaks: params.lineBreaks,
          usePanel: params.overlay.style === 'Educational',
        },
      );
      truncated = overlay.truncated;
      composites.push({ input: overlay.svg, top: 0, left: 0 });
    }

    let logoWithinMaxSize: boolean | null = null;
    let logoWithinSafeZone: boolean | null = null;
    if (params.logoUrl?.trim()) {
      try {
        const logoRes = await fetch(params.logoUrl.trim(), {
          signal: AbortSignal.timeout(15_000),
          headers: { Accept: 'image/*' },
        });
        if (logoRes.ok) {
          const maxWidth = Math.round(
            expected.width *
              Math.min(params.logoMaxRelativeWidth ?? 0.18, 0.22),
          );
          const logo = await sharp(Buffer.from(await logoRes.arrayBuffer()))
            .resize({ width: maxWidth, withoutEnlargement: true })
            .png()
            .toBuffer();
          const meta = await sharp(logo).metadata();
          const logoHeight = meta.height ?? Math.round(maxWidth / 3);
          const margin = Math.round(expected.width * 0.04);
          composites.push({
            input: logo,
            top: expected.height - logoHeight - margin,
            left: expected.width - (meta.width ?? maxWidth) - margin,
          });
          logoWithinMaxSize = (meta.width ?? 0) <= maxWidth + 1;
          logoWithinSafeZone = margin >= expected.width * 0.03;
        }
      } catch {
        logoWithinMaxSize = false;
        logoWithinSafeZone = false;
      }
    }

    const output = await sharp(source)
      .rotate()
      .resize(expected.width, expected.height, { fit: 'cover' })
      .composite(composites)
      .png({ compressionLevel: 9 })
      .toBuffer();

    const uploaded = await this.storage.uploadFile(
      params.userId,
      {
        buffer: output,
        size: output.length,
        mimetype: 'image/png',
        originalname: `youtube-thumbnail-${Date.now()}.png`,
      },
      'image',
      { publicRead: true },
    );
    return {
      url: uploaded.fileUrl,
      width: expected.width,
      height: expected.height,
      truncated,
      logoWithinMaxSize,
      logoWithinSafeZone,
    };
  }
}
