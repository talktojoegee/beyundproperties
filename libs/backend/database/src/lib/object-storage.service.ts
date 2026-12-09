import {
  DeleteObjectCommand,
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
import { randomUUID } from 'crypto';
import * as path from 'path';

export const S3_FILE_PATH_PREFIX = 's3:';

export interface StoredObjectUpload {
  buffer: Buffer;
  contentType: string;
  originalName?: string;
}

export interface StoredObjectResult {
  key: string;
  /** Canonical storage path: `s3:{key}` */
  filePath: string;
  contentType: string;
  size: number;
  url: string;
}

/**
 * Platform-wide object storage. All addon uploads must go through this service.
 * Local disk is not used for new writes.
 */
@Injectable()
export class ObjectStorageService {
  private readonly logger = new Logger(ObjectStorageService.name);
  private readonly client: S3Client | null;
  private readonly bucket: string | undefined;
  private readonly publicBaseUrl: string | undefined;
  private readonly privateBucket: boolean;
  private readonly presignExpiresSeconds: number;

  constructor(private readonly config: ConfigService<EnvConfig, true>) {
    const region = this.config.get('AWS_REGION', { infer: true });
    const accessKeyId = this.config.get('AWS_ACCESS_KEY_ID', { infer: true });
    const secretAccessKey = this.config.get('AWS_SECRET_ACCESS_KEY', {
      infer: true,
    });
    this.bucket = this.config.get('AWS_S3_BUCKET', { infer: true });
    this.publicBaseUrl = this.config.get('AWS_S3_PUBLIC_BASE_URL', {
      infer: true,
    });
    this.privateBucket = this.config.get('AWS_S3_PRIVATE_BUCKET', {
      infer: true,
    });
    this.presignExpiresSeconds = this.config.get(
      'AWS_S3_PRESIGN_EXPIRES_SECONDS',
      { infer: true },
    );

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
        'Cloud storage is not configured. Set AWS_REGION and AWS_S3_BUCKET (and either IAM role credentials or AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY) before uploading files.',
      );
    }
  }

  isS3FilePath(filePath: string | null | undefined): boolean {
    return Boolean(filePath?.startsWith(S3_FILE_PATH_PREFIX));
  }

  toStoredFilePath(key: string): string {
    return `${S3_FILE_PATH_PREFIX}${key.replace(/^\//, '')}`;
  }

  parseStoredFilePath(filePath: string): string | null {
    if (!this.isS3FilePath(filePath)) {
      return null;
    }
    return filePath.slice(S3_FILE_PATH_PREFIX.length);
  }

  /**
   * Build a tenant-scoped object key.
   * Example: tenants/{tenantId}/crm-products/2026/09/{uuid}.jpg
   */
  buildTenantKey(
    tenantId: string,
    category: string,
    fileName: string,
    ...extraSegments: string[]
  ): string {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const safeCategory = category.replace(/[^a-zA-Z0-9._-]/g, '-');
    const safeName = this.sanitizeFileName(fileName);
    const extras = extraSegments
      .filter(Boolean)
      .map((segment) => segment.replace(/[^a-zA-Z0-9._-]/g, '-'));
    return [
      'tenants',
      tenantId,
      safeCategory,
      year,
      String(month),
      ...extras,
      safeName,
    ]
      .filter(Boolean)
      .join('/');
  }

  uniqueFileName(originalName: string, fallbackExt = '.bin'): string {
    const extension = path.extname(originalName).toLowerCase() || fallbackExt;
    return `${randomUUID()}${extension.startsWith('.') ? extension : `.${extension}`}`;
  }

  async putObject(
    key: string,
    upload: StoredObjectUpload,
  ): Promise<StoredObjectResult> {
    this.assertConfigured();
    const normalizedKey = key.replace(/^\//, '');

    try {
      await this.client!.send(
        new PutObjectCommand({
          Bucket: this.bucket!,
          Key: normalizedKey,
          Body: upload.buffer,
          ContentType: upload.contentType,
        }),
      );
    } catch (error) {
      this.logger.error(
        `S3 PutObject failed for ${normalizedKey}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new ServiceUnavailableException(
        'Could not store the file in cloud storage. Check S3 permissions and try again.',
      );
    }

    const filePath = this.toStoredFilePath(normalizedKey);
    return {
      key: normalizedKey,
      filePath,
      contentType: upload.contentType,
      size: upload.buffer.length,
      url: this.resolvePublicUrl(filePath),
    };
  }

  /**
   * Presigned PUT URL so clients can upload directly to S3 (no API memory buffer).
   */
  async createUploadPresignedUrl(
    key: string,
    contentType: string,
    expiresIn = this.presignExpiresSeconds,
  ): Promise<{
    key: string;
    filePath: string;
    uploadUrl: string;
    contentType: string;
    expiresIn: number;
    publicUrl: string;
  }> {
    this.assertConfigured();
    const normalizedKey = key.replace(/^\//, '');
    const uploadUrl = await getSignedUrl(
      this.client!,
      new PutObjectCommand({
        Bucket: this.bucket!,
        Key: normalizedKey,
        ContentType: contentType,
      }),
      { expiresIn },
    );
    const filePath = this.toStoredFilePath(normalizedKey);
    return {
      key: normalizedKey,
      filePath,
      uploadUrl,
      contentType,
      expiresIn,
      publicUrl: this.resolvePublicUrl(filePath),
    };
  }

  async putTenantObject(
    tenantId: string,
    category: string,
    upload: StoredObjectUpload,
    options?: {
      fileName?: string;
      extraSegments?: string[];
      fallbackExt?: string;
    },
  ): Promise<StoredObjectResult> {
    const storedName =
      options?.fileName ??
      this.uniqueFileName(
        upload.originalName ?? 'upload.bin',
        options?.fallbackExt ?? '.bin',
      );
    const key = this.buildTenantKey(
      tenantId,
      category,
      storedName,
      ...(options?.extraSegments ?? []),
    );
    return this.putObject(key, upload);
  }

  async deleteObject(filePathOrKey: string): Promise<void> {
    if (!this.isConfigured()) {
      return;
    }
    const key =
      this.parseStoredFilePath(filePathOrKey) ??
      filePathOrKey.replace(/^\//, '');
    if (!key) {
      return;
    }
    try {
      await this.client!.send(
        new DeleteObjectCommand({
          Bucket: this.bucket!,
          Key: key,
        }),
      );
    } catch {
      // ignore missing objects
    }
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

  resolvePublicUrl(filePath: string): string {
    const key = this.parseStoredFilePath(filePath);
    if (!key) {
      // Legacy local path — keep relative URL so old rows still resolve via static mount.
      return filePath.startsWith('/')
        ? filePath
        : `/api/v1/uploads/${filePath.replace(/\\/g, '/')}`;
    }

    if (this.publicBaseUrl) {
      return `${this.publicBaseUrl.replace(/\/$/, '')}/${key}`;
    }

    if (this.bucket) {
      const region =
        this.config.get('AWS_REGION', { infer: true }) ?? 'us-east-1';
      return `https://${this.bucket}.s3.${region}.amazonaws.com/${key}`;
    }

    return filePath;
  }

  /**
   * Resolve a stored path for API responses.
   * - `s3:...` → public/CDN URL
   * - legacy relative path → `/api/v1/uploads/{legacyFolder}/...`
   */
  resolveFileUrl(filePath: string, legacyFolder?: string): string {
    if (this.isS3FilePath(filePath)) {
      return this.resolvePublicUrl(filePath);
    }
    if (
      filePath.startsWith('http://') ||
      filePath.startsWith('https://') ||
      filePath.startsWith('/')
    ) {
      return filePath;
    }
    const folder = (legacyFolder ?? '').replace(/^\/+|\/+$/g, '');
    const normalized = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
    return folder
      ? `/api/v1/uploads/${folder}/${normalized}`
      : `/api/v1/uploads/${normalized}`;
  }

  async resolveAccessibleUrl(
    filePath: string,
    legacyStaticPrefix?: string,
  ): Promise<string> {
    const key = this.parseStoredFilePath(filePath);
    if (!key) {
      if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
        return filePath;
      }
      if (filePath.startsWith('/')) {
        return filePath;
      }
      const prefix = (legacyStaticPrefix ?? 'uploads').replace(/^\/|\/$/g, '');
      return `/api/v1/${prefix}/${filePath.replace(/\\/g, '/')}`;
    }

    if (!this.isConfigured()) {
      return this.resolvePublicUrl(filePath);
    }

    if (!this.privateBucket) {
      return this.resolvePublicUrl(filePath);
    }

    return getSignedUrl(
      this.client!,
      new GetObjectCommand({ Bucket: this.bucket!, Key: key }),
      { expiresIn: this.presignExpiresSeconds },
    );
  }

  private sanitizeFileName(name: string): string {
    const base = path
      .basename(name)
      .replace(/[^\w.\-()+]/g, '_')
      .trim();
    return base || `${randomUUID()}.bin`;
  }
}
