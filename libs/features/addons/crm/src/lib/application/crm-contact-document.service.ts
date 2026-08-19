import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { API_PREFIX, getCrmContactDocumentLabel } from '@saas/constants';
import { randomUUID } from 'crypto';
import { access, mkdir, readFile, writeFile } from 'fs/promises';
import * as path from 'path';

const MAX_CONTACT_DOCUMENTS = 20;
const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_KYC_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_PROFILE_PHOTO_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

export interface UploadedContactDocumentFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class CrmContactDocumentService {
  private readonly uploadRoot = path.join(process.cwd(), 'uploads', 'crm-contacts');

  constructor(private readonly prisma: PrismaService) {}

  async uploadDocuments(
    tenantId: string,
    input: {
      contactId: string;
      files: UploadedContactDocumentFile[];
      documentTypes: string[];
    },
  ) {
    if (!input.files.length) {
      return [];
    }

    if (input.files.length !== input.documentTypes.length) {
      throw new BadRequestException(
        'Each uploaded file must have a matching document type',
      );
    }

    await this.requireContact(tenantId, input.contactId);

    const existingCount = await this.prisma.crmContactDocument.count({
      where: { tenantId, contactId: input.contactId },
    });

    if (existingCount + input.files.length > MAX_CONTACT_DOCUMENTS) {
      throw new BadRequestException(
        `You can upload at most ${MAX_CONTACT_DOCUMENTS} documents per contact`,
      );
    }

    const targetDir = path.join(this.uploadRoot, tenantId, input.contactId);
    await mkdir(targetDir, { recursive: true });

    const created = [];

    for (let index = 0; index < input.files.length; index += 1) {
      const file = input.files[index];
      const documentType = input.documentTypes[index];

      if (!documentType?.trim()) {
        throw new BadRequestException('Document type is required for each file');
      }

      if (!ALLOWED_KYC_DOCUMENT_MIME_TYPES.has(file.mimetype)) {
        throw new BadRequestException(
          `Unsupported file type: ${file.mimetype}. Use PDF, PNG, JPG, or JPEG.`,
        );
      }

      if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
        throw new BadRequestException(
          `Each document must be ${MAX_DOCUMENT_SIZE_BYTES / (1024 * 1024)}MB or smaller`,
        );
      }

      const extension = path.extname(file.originalname) || '.bin';
      const storedName = `${randomUUID()}${extension}`;
      const relativePath = path.posix.join(
        tenantId,
        input.contactId,
        storedName,
      );
      const absolutePath = path.join(this.uploadRoot, relativePath);

      await writeFile(absolutePath, file.buffer);

      const row = await this.prisma.crmContactDocument.create({
        data: {
          tenantId,
          contactId: input.contactId,
          documentType,
          fileName: file.originalname,
          filePath: relativePath,
          mimeType: file.mimetype,
          fileSize: file.size,
        },
      });

      created.push(this.toPublicSummary(row));
    }

    return created;
  }

  async uploadProfilePicture(
    tenantId: string,
    contactId: string,
    file: UploadedContactDocumentFile,
  ) {
    if (
      !ALLOWED_PROFILE_PHOTO_MIME_TYPES.has(file.mimetype) ||
      !file.mimetype.startsWith('image/')
    ) {
      throw new BadRequestException(
        'Profile picture must be a PNG or JPG/JPEG image',
      );
    }

    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      throw new BadRequestException(
        `Profile picture must be ${MAX_DOCUMENT_SIZE_BYTES / (1024 * 1024)}MB or smaller`,
      );
    }

    await this.requireContact(tenantId, contactId);

    const targetDir = path.join(this.uploadRoot, tenantId, contactId);
    await mkdir(targetDir, { recursive: true });

    const extension = path.extname(file.originalname) || '.jpg';
    const storedName = `profile${extension}`;
    const relativePath = path.posix.join(tenantId, contactId, storedName);
    const absolutePath = path.join(this.uploadRoot, relativePath);

    await writeFile(absolutePath, file.buffer);

    await this.prisma.crmContact.update({
      where: { id: contactId },
      data: { profilePicturePath: relativePath },
    });

    return {
      profilePictureUrl: this.buildPublicUrl(relativePath),
    };
  }

  async listDocuments(tenantId: string, contactId: string) {
    await this.requireContact(tenantId, contactId);

    const rows = await this.prisma.crmContactDocument.findMany({
      where: { tenantId, contactId },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => this.toPublicSummary(row));
  }

  async getDownloadPayload(tenantId: string, documentId: string) {
    const row = await this.prisma.crmContactDocument.findFirst({
      where: { id: documentId, tenantId },
    });
    if (!row) {
      throw new NotFoundException('Document not found');
    }

    const absolutePath = path.join(this.uploadRoot, row.filePath);
    try {
      await access(absolutePath);
    } catch {
      throw new NotFoundException('Document file is unavailable');
    }

    const buffer = await readFile(absolutePath);

    return {
      file: buffer.toString('base64'),
      fileName: row.fileName,
      contentType: row.mimeType ?? 'application/octet-stream',
    };
  }

  async removeDocument(tenantId: string, contactId: string, documentId: string) {
    const row = await this.prisma.crmContactDocument.findFirst({
      where: { id: documentId, tenantId, contactId },
    });
    if (!row) {
      throw new NotFoundException('Document not found');
    }

    await this.prisma.crmContactDocument.delete({ where: { id: documentId } });
    return { message: 'Document removed' };
  }

  private async requireContact(tenantId: string, contactId: string) {
    const contact = await this.prisma.crmContact.findFirst({
      where: { id: contactId, tenantId, deletedAt: null },
    });
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }
    return contact;
  }

  private buildPublicUrl(relativePath: string) {
    return `/${API_PREFIX}/uploads/crm-contacts/${relativePath.replace(/\\/g, '/')}`;
  }

  toPublicSummary(row: {
    id: string;
    contactId: string;
    documentType: string;
    fileName: string;
    filePath: string;
    mimeType: string | null;
    fileSize: number | null;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      contactId: row.contactId,
      documentType: row.documentType,
      documentLabel: getCrmContactDocumentLabel(row.documentType),
      fileName: row.fileName,
      url: this.buildPublicUrl(row.filePath),
      downloadUrl: `/${API_PREFIX}/crm/contacts/documents/${row.id}/download`,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
