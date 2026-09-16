import { BadRequestException, Injectable } from '@nestjs/common';
import { ObjectStorageService } from '@saas/database';
import { unlink } from 'fs/promises';
import * as path from 'path';
import {
  MEDIA_ALLOWED_MIME_TYPES,
  MEDIA_AUDIO_MAX_FILE_SIZE,
  MEDIA_AUDIO_MIME_TYPES,
  MEDIA_MAX_FILE_SIZE,
  MEDIA_MIME_EXTENSION_MAP,
} from '../media.constants';

export interface UploadedMediaFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class MediaStorageService {
  private readonly employeeUploadRoot = path.join(
    process.cwd(),
    'uploads',
    'hr-employees',
  );

  private readonly tenantUploadRoot = path.join(
    process.cwd(),
    'uploads',
    'media',
  );

  constructor(private readonly objectStorage: ObjectStorageService) {}

  validateFile(file: UploadedMediaFile) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('No file provided');
    }

    const mimeType = this.resolveMimeType(file);
    if (!MEDIA_ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new BadRequestException(`Unsupported file type: ${mimeType}`);
    }

    if (MEDIA_AUDIO_MIME_TYPES.has(mimeType)) {
      if (file.size > MEDIA_AUDIO_MAX_FILE_SIZE) {
        throw new BadRequestException('Audio files must be 10MB or smaller');
      }
    } else if (file.size > MEDIA_MAX_FILE_SIZE) {
      throw new BadRequestException('File must be 25MB or smaller');
    }

    return mimeType;
  }

  async saveEmployeeFile(
    tenantId: string,
    employeeId: string,
    file: UploadedMediaFile,
  ) {
    const mimeType = this.validateFile(file);
    const stored = await this.objectStorage.putTenantObject(
      tenantId,
      'hr-employees',
      {
        buffer: file.buffer,
        contentType: mimeType,
        originalName: file.originalname,
      },
      {
        extraSegments: [employeeId, 'media'],
      },
    );

    return {
      fileName: file.originalname,
      filePath: stored.filePath,
      mimeType,
      fileSize: file.size,
    };
  }

  async saveTenantFile(tenantId: string, file: UploadedMediaFile) {
    const mimeType = this.validateFile(file);
    const stored = await this.objectStorage.putTenantObject(tenantId, 'media', {
      buffer: file.buffer,
      contentType: mimeType,
      originalName: file.originalname,
    });

    return {
      fileName: file.originalname,
      filePath: stored.filePath,
      mimeType,
      fileSize: file.size,
    };
  }

  async removeTenantFile(relativePath: string) {
    if (this.objectStorage.isS3FilePath(relativePath)) {
      await this.objectStorage.deleteObject(relativePath);
      return;
    }

    try {
      await unlink(path.join(this.tenantUploadRoot, relativePath));
    } catch {
      // ignore missing files
    }
  }

  resolvePublicUrl(filePath: string): string {
    if (this.objectStorage.isS3FilePath(filePath)) {
      return this.objectStorage.resolvePublicUrl(filePath);
    }
    return `/api/v1/uploads/media/${filePath.replace(/\\/g, '/')}`;
  }

  async removeEmployeeFile(relativePath: string) {
    if (this.objectStorage.isS3FilePath(relativePath)) {
      await this.objectStorage.deleteObject(relativePath);
      return;
    }

    try {
      await unlink(path.join(this.employeeUploadRoot, relativePath));
    } catch {
      // ignore missing files
    }
  }

  /** @deprecated use removeEmployeeFile or removeTenantFile */
  async removeFile(relativePath: string) {
    await this.removeEmployeeFile(relativePath);
  }

  resolveMimeType(file: UploadedMediaFile) {
    if (file.mimetype && file.mimetype !== 'application/octet-stream') {
      return file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;
    }

    const extension = path.extname(file.originalname).toLowerCase();
    return MEDIA_MIME_EXTENSION_MAP[extension] ?? file.mimetype;
  }
}
