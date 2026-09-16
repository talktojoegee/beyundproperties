import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HrEmployeeDocumentType } from '@saas/constants';
import { ObjectStorageService, PrismaService } from '@saas/database';
import { unlink } from 'fs/promises';
import * as path from 'path';

const PROFILE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const RESUME_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const DOCUMENT_MIME_TYPES = new Set([
  ...PROFILE_MIME_TYPES,
  ...RESUME_MIME_TYPES,
  'text/plain',
]);

const MAX_PROFILE_SIZE = 5 * 1024 * 1024;
const MAX_RESUME_SIZE = 10 * 1024 * 1024;
const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;

export interface UploadedHrDocumentFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class HrEmployeeDocumentService {
  private readonly uploadRoot = path.join(
    process.cwd(),
    'uploads',
    'hr-employees',
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async listForEmployee(tenantId: string, employeeId: string) {
    await this.requireEmployee(tenantId, employeeId);

    const rows = await this.prisma.hrEmployeeDocument.findMany({
      where: { tenantId, employeeId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => this.toDto(row));
  }

  async upload(
    tenantId: string,
    employeeId: string,
    type: HrEmployeeDocumentType,
    file: UploadedHrDocumentFile,
  ) {
    await this.requireEmployee(tenantId, employeeId);
    this.validateFile(type, file);
    const mimeType = this.resolveMimeType(file);

    const existing = await this.prisma.hrEmployeeDocument.findUnique({
      where: {
        employeeId_type: {
          employeeId,
          type,
        },
      },
    });

    const stored = await this.objectStorage.putTenantObject(
      tenantId,
      'hr-employees',
      {
        buffer: file.buffer,
        contentType: mimeType,
        originalName: file.originalname,
      },
      {
        extraSegments: [employeeId],
        fallbackExt: this.defaultExtension(type),
      },
    );

    if (existing) {
      await this.removeFileIfExists(existing.filePath);
      const updated = await this.prisma.hrEmployeeDocument.update({
        where: { id: existing.id },
        data: {
          fileName: file.originalname,
          filePath: stored.filePath,
          mimeType,
          fileSize: file.size,
        },
      });
      const dto = this.toDto(updated);
      await this.syncLinkedUserAvatar(employeeId, type, dto.url);
      return dto;
    }

    const created = await this.prisma.hrEmployeeDocument.create({
      data: {
        tenantId,
        employeeId,
        type,
        fileName: file.originalname,
        filePath: stored.filePath,
        mimeType,
        fileSize: file.size,
      },
    });

    const dto = this.toDto(created);
    await this.syncLinkedUserAvatar(employeeId, type, dto.url);
    return dto;
  }

  private async syncLinkedUserAvatar(
    employeeId: string,
    type: HrEmployeeDocumentType,
    avatarUrl: string,
  ) {
    if (type !== 'profile_picture') {
      return;
    }

    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, deletedAt: null },
      select: { userId: true },
    });

    if (!employee?.userId) {
      return;
    }

    await this.prisma.user.update({
      where: { id: employee.userId },
      data: { avatarUrl },
    });
  }

  private validateFile(
    type: HrEmployeeDocumentType,
    file: UploadedHrDocumentFile,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('No file provided');
    }

    const mimetype = this.resolveMimeType(file);

    const allowedTypes =
      type === 'profile_picture'
        ? PROFILE_MIME_TYPES
        : type === 'resume'
          ? RESUME_MIME_TYPES
          : DOCUMENT_MIME_TYPES;

    const maxSize =
      type === 'profile_picture'
        ? MAX_PROFILE_SIZE
        : type === 'resume'
          ? MAX_RESUME_SIZE
          : MAX_DOCUMENT_SIZE;

    if (!allowedTypes.has(mimetype)) {
      throw new BadRequestException(`Unsupported file type: ${mimetype}`);
    }

    if (file.size > maxSize) {
      throw new BadRequestException(
        `File must be ${maxSize / (1024 * 1024)}MB or smaller`,
      );
    }
  }

  private resolveMimeType(file: UploadedHrDocumentFile) {
    if (file.mimetype && file.mimetype !== 'application/octet-stream') {
      return file.mimetype;
    }

    const extension = path.extname(file.originalname).toLowerCase();
    const byExtension: Record<string, string> = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.gif': 'image/gif',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx':
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.txt': 'text/plain',
    };

    return (
      byExtension[extension] ?? file.mimetype ?? 'application/octet-stream'
    );
  }

  private defaultExtension(type: HrEmployeeDocumentType) {
    if (type === 'profile_picture') {
      return '.jpg';
    }
    if (type === 'resume') {
      return '.pdf';
    }
    return '.bin';
  }

  private async requireEmployee(tenantId: string, employeeId: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
    });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }
    return employee;
  }

  private async removeFileIfExists(relativePath: string) {
    if (this.objectStorage.isS3FilePath(relativePath)) {
      await this.objectStorage.deleteObject(relativePath);
      return;
    }

    try {
      await unlink(path.join(this.uploadRoot, relativePath));
    } catch {
      // ignore missing files
    }
  }

  private toDto(row: {
    id: string;
    type: string;
    fileName: string;
    filePath: string;
    mimeType: string | null;
    fileSize: number | null;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      type: row.type,
      fileName: row.fileName,
      url: this.objectStorage.resolveFileUrl(row.filePath, 'hr-employees'),
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
