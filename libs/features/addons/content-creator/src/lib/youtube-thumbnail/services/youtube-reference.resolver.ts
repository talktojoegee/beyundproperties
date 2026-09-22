import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
]);

const YTIMG_HOSTS = new Set(['i.ytimg.com', 'img.youtube.com']);

export type ResolvedYoutubeReference = {
  source: 'youtube';
  youtubeUrl: string;
  videoId: string;
  imageUrl: string;
  width: number;
  height: number;
  byteLength: number;
  contentType: string;
  sha256: string;
  fetchStatus: 'ok' | 'failed';
  buffer: Buffer;
};

/**
 * Strict YouTube thumbnail reference resolver (v1.3 hardening).
 * Approved hosts only, 11-char video IDs, i.ytimg candidates, redirect blocked, size/type checks.
 */
@Injectable()
export class YoutubeReferenceResolver {
  private readonly logger = new Logger(YoutubeReferenceResolver.name);
  private readonly timeoutMs = Number(
    process.env.THUMBNAIL_REFERENCE_TIMEOUT_MS ?? 8000,
  );
  private readonly maxBytes = Number(
    process.env.THUMBNAIL_MAX_REFERENCE_BYTES ?? 12_582_912,
  );

  async resolve(youtubeUrl: string): Promise<ResolvedYoutubeReference> {
    const videoId = extractYoutubeVideoId(youtubeUrl);
    if (!videoId) {
      throw new BadRequestException({
        errorCode: 'INVALID_REQUIRED_ASSET',
        message:
          'YouTube reference URL is invalid or uses a non-approved host.',
        recoverable: true,
      });
    }

    const candidates = [
      `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
      `https://i.ytimg.com/vi/${videoId}/sddefault.jpg`,
      `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    ];

    let lastError: unknown;
    for (const candidate of candidates) {
      try {
        const fetched = await this.fetchApprovedImage(candidate);
        const meta = await sharp(fetched.buffer).metadata();
        if (!meta.width || !meta.height)
          throw new Error('Invalid image dimensions');
        if ((meta.pages ?? 1) > 1)
          throw new Error('Animated/multi-page images are not allowed');
        return {
          source: 'youtube',
          youtubeUrl,
          videoId,
          imageUrl: candidate,
          width: meta.width,
          height: meta.height,
          byteLength: fetched.buffer.length,
          contentType: fetched.contentType,
          sha256: createHash('sha256').update(fetched.buffer).digest('hex'),
          fetchStatus: 'ok',
          buffer: fetched.buffer,
        };
      } catch (error) {
        lastError = error;
        this.logger.warn(
          `YouTube reference candidate failed (${candidate}): ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    throw new BadRequestException({
      errorCode: 'INVALID_REQUIRED_ASSET',
      message:
        'Unable to resolve an approved YouTube thumbnail image for the supplied URL.',
      recoverable: true,
      detail:
        lastError instanceof Error ? lastError.message : String(lastError),
    });
  }

  private async fetchApprovedImage(
    url: string,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const parsed = new URL(url);
    if (!YTIMG_HOSTS.has(parsed.hostname)) {
      throw new Error(`Host not approved: ${parsed.hostname}`);
    }
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(this.timeoutMs),
      headers: { Accept: 'image/jpeg,image/png,image/webp' },
    });
    if (response.status >= 300 && response.status < 400) {
      throw new Error('Redirects are blocked for reference fetching');
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const contentType = response.headers.get('content-type') ?? '';
    if (!/^image\/(jpeg|jpg|png|webp)\b/i.test(contentType)) {
      throw new Error(`Unsupported content-type: ${contentType}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > this.maxBytes)
      throw new Error('Reference exceeds max byte limit');
    return { buffer, contentType };
  }
}

export function extractYoutubeVideoId(raw: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host) && !YTIMG_HOSTS.has(host)) return null;

  if (YTIMG_HOSTS.has(host)) {
    const match = parsed.pathname.match(/\/vi\/([a-zA-Z0-9_-]{11})\//);
    return match?.[1] ?? null;
  }
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').slice(0, 11);
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }
  const v = parsed.searchParams.get('v');
  if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
  const embed = parsed.pathname.match(
    /\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/,
  );
  return embed?.[1] ?? null;
}
