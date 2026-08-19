import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import * as path from 'path';
import {
  MEDIA_ALLOWED_MIME_TYPES,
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

  validateFile(file: UploadedMediaFile) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('No file provided');
    }

    const mimeType = this.resolveMimeType(file);
    if (!MEDIA_ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new BadRequestException(`Unsupported file type: ${mimeType}`);
    }

    if (file.size > MEDIA_MAX_FILE_SIZE) {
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
    const extension =
      path.extname(file.originalname) ||
      this.extensionForMime(mimeType) ||
      '.bin';
    const storedName = `${randomUUID()}${extension}`;
    const relativePath = path.join(tenantId, employeeId, 'media', storedName);
    const absolutePath = path.join(this.employeeUploadRoot, relativePath);

    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    return {
      fileName: file.originalname,
      filePath: relativePath,
      mimeType,
      fileSize: file.size,
    };
  }

  async saveTenantFile(tenantId: string, file: UploadedMediaFile) {
    const mimeType = this.validateFile(file);
    const extension =
      path.extname(file.originalname) ||
      this.extensionForMime(mimeType) ||
      '.bin';
    const storedName = `${randomUUID()}${extension}`;
    const relativePath = path.join(tenantId, 'files', storedName);
    const absolutePath = path.join(this.tenantUploadRoot, relativePath);

    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    return {
      fileName: file.originalname,
      filePath: relativePath,
      mimeType,
      fileSize: file.size,
    };
  }

  async removeEmployeeFile(relativePath: string) {
    try {
      await unlink(path.join(this.employeeUploadRoot, relativePath));
    } catch {
      // ignore missing files
    }
  }

  async removeTenantFile(relativePath: string) {
    try {
      await unlink(path.join(this.tenantUploadRoot, relativePath));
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

  private extensionForMime(mimeType: string) {
    const entry = Object.entries(MEDIA_MIME_EXTENSION_MAP).find(
      ([, value]) => value === mimeType,
    );
    return entry?.[0] ?? null;
  }
}
