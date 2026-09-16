import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';

export const S3_FILE_PATH_PREFIX = 's3:';

@Injectable()
export class CreatorS3StorageService {
  private readonly logger = new Logger(CreatorS3StorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket: string | undefined;
  private readonly presignExpiresSeconds: number;
  private readonly privateBucket: boolean;
  private readonly publicBaseUrl: string | undefined;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {
    const region = this.config.get('AWS_REGION', { infer: true });
    const accessKeyId = this.config.get('AWS_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = this.config.get('AWS_SECRET_ACCESS_KEY', {
      infer: true,
    });
    this.bucket = this.config.get('AWS_S3_BUCKET', { infer: true });
    this.presignExpiresSeconds = this.config.get(
      'AWS_S3_PRESIGN_EXPIRES_SECONDS',
      { infer: true },
    );
    this.privateBucket = this.config.get('AWS_S3_PRIVATE_BUCKET', {
      infer: true,
    });
    this.publicBaseUrl = this.config.get('AWS_S3_PUBLIC_BASE_URL', {
      infer: true,
    });

    // Prefer explicit keys for local/dev. In ECS, omit credentials so the
    // default provider chain uses the task IAM role.
    if (region && this.bucket) {
      this.client = new S3Client({
        region,
        ...(accessKeyId && secretAccessKey
          ? { credentials: { accessKeyId, secretAccessKey } }
          : {}),
      });
    } else {
      this.client = null;
    }
  }

  isConfigured(): boolean {
    return Boolean(this.client && this.bucket);
  }

  assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        'Creative storage (AWS S3) is not configured. Set AWS_REGION and AWS_S3_BUCKET (and either IAM role credentials or AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY).',
      );
    }
  }

  buildCreativeKey(
    tenantId: string,
    domain: string,
    jobId: string,
    extension: string,
  ): string {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const normalizedDomain = domain.toLowerCase();
    const ext = extension.startsWith('.') ? extension : `.${extension}`;
    return `tenants/${tenantId}/creative/${normalizedDomain}/${year}/${month}/${jobId}${ext}`;
  }

  toStoredFilePath(key: string): string {
    return `${S3_FILE_PATH_PREFIX}${key}`;
  }

  parseStoredFilePath(filePath: string): string | null {
    if (!filePath.startsWith(S3_FILE_PATH_PREFIX)) {
      return null;
    }
    return filePath.slice(S3_FILE_PATH_PREFIX.length);
  }

  isS3FilePath(filePath: string): boolean {
    return filePath.startsWith(S3_FILE_PATH_PREFIX);
  }

  async putObject(key: string, body: Buffer, contentType: string) {
    this.assertConfigured();
    await this.client!.send(
      new PutObjectCommand({
        Bucket: this.bucket!,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return {
      key,
      filePath: this.toStoredFilePath(key),
      contentType,
      size: body.length,
    };
  }

  /**
   * Short, stable URL for DB persistence (never a long-lived-expiring
   * presigned URL). Prefer CDN base when configured; otherwise store `s3:key`.
   */
  buildStableMediaUrl(key: string): string {
    const normalized = key.replace(/^\//, '');
    if (this.publicBaseUrl) {
      return `${this.publicBaseUrl.replace(/\/$/, '')}/${normalized}`;
    }
    return this.toStoredFilePath(normalized);
  }

  async getPresignedUrl(key: string, expiresIn = this.presignExpiresSeconds) {
    this.assertConfigured();

    if (!this.privateBucket && this.publicBaseUrl) {
      return `${this.publicBaseUrl.replace(/\/$/, '')}/${key}`;
    }

    return getSignedUrl(
      this.client!,
      new GetObjectCommand({ Bucket: this.bucket!, Key: key }),
      { expiresIn },
    );
  }

  async getObjectBuffer(filePathOrKey: string): Promise<Buffer> {
    this.assertConfigured();
    const key =
      this.parseStoredFilePath(filePathOrKey) ??
      filePathOrKey.replace(/^\//, '');
    if (!key) {
      throw new ServiceUnavailableException('Invalid storage path');
    }

    const response = await this.client!.send(
      new GetObjectCommand({
        Bucket: this.bucket!,
        Key: key,
      }),
    );
    const bytes = await response.Body?.transformToByteArray();
    if (!bytes) {
      throw new ServiceUnavailableException(
        'Stored file is empty or unavailable',
      );
    }
    return Buffer.from(bytes);
  }

  async resolveFileUrl(filePath: string): Promise<string | null> {
    if (!filePath) {
      return null;
    }

    // Already an absolute http(s) URL (CDN or external)
    if (/^https?:\/\//i.test(filePath)) {
      return filePath;
    }

    const key = this.parseStoredFilePath(filePath) ?? filePath;
    if (!this.isConfigured()) {
      this.logger.warn('S3 not configured; cannot resolve creative asset URL');
      return null;
    }
    return this.getPresignedUrl(key);
  }

  async downloadFromUrl(url: string): Promise<{
    buffer: Buffer;
    contentType: string;
    extension: string;
  }> {
    if (!this.isAllowedDownloadHost(url)) {
      throw new Error(`Download host is not allowed: ${url}`);
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(
        `Failed to download generated file (${response.status}): ${url}`,
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType =
      response.headers.get('content-type') ?? 'application/octet-stream';
    const extension = this.extensionFromContentType(contentType, url);

    return { buffer, contentType, extension };
  }

  private isAllowedDownloadHost(url: string): boolean {
    try {
      const hostname = new URL(url).hostname.toLowerCase();
      return (
        hostname.endsWith('.poyo.ai') ||
        hostname === 'poyo.ai' ||
        hostname.endsWith('.doculator.org')
      );
    } catch {
      return false;
    }
  }

  private extensionFromContentType(contentType: string, url: string) {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'audio/mpeg': '.mp3',
      'audio/mp3': '.mp3',
      'audio/wav': '.wav',
      'audio/x-wav': '.wav',
    };

    if (map[contentType]) {
      return map[contentType];
    }

    try {
      const pathname = new URL(url).pathname;
      const ext = pathname.match(/\.[a-z0-9]+$/i)?.[0];
      if (ext) {
        return ext;
      }
    } catch {
      // ignore
    }

    return '.bin';
  }
}
