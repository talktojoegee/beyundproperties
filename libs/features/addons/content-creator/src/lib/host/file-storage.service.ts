import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { CreatorS3StorageService } from '../application/creator-s3-storage.service';

export type UploadMulterFile = {
  buffer: Buffer;
  size: number;
  mimetype: string;
  originalname: string;
};

export type UploadKind = 'image' | 'audio' | 'video';

export interface UploadFileResult {
  fileUrl: string;
  s3Key: string;
  bucket: string;
  contentType: string;
  fileSize: number;
  kind: UploadKind;
  originalName: string;
  expiresInSeconds?: number;
}

export interface UploadFileOptions {
  publicRead?: boolean;
}

/**
 * Host FileStorageService for youtube-thumbnail.
 * Prefers CreatorS3StorageService; falls back to local disk when S3 is not configured.
 * Portable `userId` is used as the tenant folder segment with domain `thumbnail`.
 */
@Injectable()
export class FileStorageService {
  private readonly logger = new Logger(FileStorageService.name);
  private readonly rootDir: string;
  private readonly publicBaseUrl: string;

  constructor(
    private readonly config: ConfigService,
    private readonly s3: CreatorS3StorageService,
  ) {
    this.rootDir =
      this.config.get<string>('THUMBNAIL_STORAGE_DIR')?.trim() ||
      path.join(process.cwd(), 'thumbnail-storage');
    this.publicBaseUrl = (
      this.config.get<string>('THUMBNAIL_PUBLIC_BASE_URL')?.trim() ||
      'http://localhost:3000/thumbnail-assets'
    ).replace(/\/$/, '');
  }

  isConfigured(): boolean {
    // S3 preferred; disk fallback always available when S3 is unset.
    return true;
  }

  async uploadFile(
    userId: string,
    file: UploadMulterFile,
    kind: UploadKind = 'image',
    _options?: UploadFileOptions,
  ): Promise<UploadFileResult> {
    if (this.s3.isConfigured()) {
      return this.uploadToS3(userId, file, kind);
    }
    return this.uploadToDisk(userId, file, kind);
  }

  async ensurePublicUrl(url: string): Promise<string> {
    if (!url) return url;
    if (!this.s3.isConfigured()) return url;
    if (/^https?:\/\//i.test(url) && !this.s3.isS3FilePath(url)) {
      return url;
    }
    const resolved = await this.s3.resolveFileUrl(url);
    return resolved ?? url;
  }

  async resolveUrlForExternalProvider(url: string): Promise<string> {
    if (!url) return url;
    if (!this.s3.isConfigured()) return url;
    if (/^https?:\/\//i.test(url) && !this.s3.isS3FilePath(url)) {
      // Still may be a stable CDN URL; private-bucket hosts store s3: keys.
      return url;
    }
    const key =
      this.s3.parseStoredFilePath(url) ??
      (url.startsWith('tenants/') ? url : null);
    if (key) {
      return this.s3.getPresignedUrl(key);
    }
    const resolved = await this.s3.resolveFileUrl(url);
    return resolved ?? url;
  }

  async resolveProviderUrls(urls: string[]): Promise<string[]> {
    return Promise.all(
      urls.map((url) => this.resolveUrlForExternalProvider(url)),
    );
  }

  private async uploadToS3(
    userId: string,
    file: UploadMulterFile,
    kind: UploadKind,
  ): Promise<UploadFileResult> {
    const ext = (file.originalname.split('.').pop() || 'png').toLowerCase();
    const hash = createHash('sha1')
      .update(file.buffer)
      .digest('hex')
      .slice(0, 12);
    const jobId = `${kind}-${Date.now()}-${hash}`;
    const key = this.s3.buildCreativeKey(userId, 'thumbnail', jobId, `.${ext}`);
    const stored = await this.s3.putObject(key, file.buffer, file.mimetype);
    const fileUrl =
      (await this.s3.resolveFileUrl(stored.filePath)) ??
      (await this.s3.getPresignedUrl(key));

    this.logger.debug(`S3 stored ${key} (${file.size} bytes)`);

    return {
      fileUrl,
      s3Key: key,
      bucket: 's3',
      contentType: file.mimetype,
      fileSize: file.size,
      kind,
      originalName: file.originalname || `upload-${randomUUID()}.${ext}`,
    };
  }

  private async uploadToDisk(
    userId: string,
    file: UploadMulterFile,
    kind: UploadKind,
  ): Promise<UploadFileResult> {
    await fs.mkdir(this.rootDir, { recursive: true });
    const ext = (file.originalname.split('.').pop() || 'png').toLowerCase();
    const hash = createHash('sha1')
      .update(file.buffer)
      .digest('hex')
      .slice(0, 12);
    const key = `${kind}/${userId}/${Date.now()}-${hash}.${ext}`;
    const abs = path.join(this.rootDir, key);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, file.buffer);
    const fileUrl = `${this.publicBaseUrl}/${key}`;
    this.logger.debug(`Disk stored ${key} (${file.size} bytes)`);
    return {
      fileUrl,
      s3Key: key,
      bucket: 'local',
      contentType: file.mimetype,
      fileSize: file.size,
      kind,
      originalName: file.originalname || `upload-${randomUUID()}.${ext}`,
    };
  }
}
