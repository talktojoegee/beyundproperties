import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  API_PREFIX,
  getPropertyOwnershipDocumentLabel,
} from '@saas/constants';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { access, mkdir, readFile, writeFile } from 'fs/promises';
import * as path from 'path';

const MAX_OWNERSHIP_DOCUMENTS = 20;
const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export interface UploadedOwnershipDocumentFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class PropertyOwnershipDocumentService {
  private readonly uploadRoot = path.join(
    process.cwd(),
    'uploads',
    'property-ownership',
  );

  constructor(private readonly prisma: PrismaService) {}

  async uploadDocuments(
    tenantId: string,
    input: {
      propertyId: string;
      eventId?: string;
      requestId?: string;
      ownerId?: string;
      files: UploadedOwnershipDocumentFile[];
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

    if (input.files.length > MAX_OWNERSHIP_DOCUMENTS) {
      throw new BadRequestException(
        `You can upload at most ${MAX_OWNERSHIP_DOCUMENTS} documents per allocation`,
      );
    }

    const targetDir = path.join(this.uploadRoot, tenantId, input.propertyId);
    await mkdir(targetDir, { recursive: true });

    const created = [];

    for (let index = 0; index < input.files.length; index += 1) {
      const file = input.files[index];
      const documentType = input.documentTypes[index];

      if (!documentType?.trim()) {
        throw new BadRequestException('Document type is required for each file');
      }

      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        throw new BadRequestException(
          `Unsupported file type: ${file.mimetype}`,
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
        input.propertyId,
        storedName,
      );
      const absolutePath = path.join(this.uploadRoot, relativePath);

      await writeFile(absolutePath, file.buffer);

      const row = await this.prisma.propertyOwnershipDocument.create({
        data: {
          tenantId,
          propertyId: input.propertyId,
          eventId: input.eventId ?? null,
          requestId: input.requestId ?? null,
          ownerId: input.ownerId ?? null,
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

  async listDocuments(
    tenantId: string,
    filters: {
      propertyId?: string;
      ownerId?: string;
      requestId?: string;
      eventId?: string;
      contactId?: string;
    },
  ) {
    if (filters.contactId) {
      return this.listDocumentsForContact(tenantId, filters.contactId, filters);
    }

    const rows = await this.prisma.propertyOwnershipDocument.findMany({
      where: {
        tenantId,
        ...(filters.propertyId ? { propertyId: filters.propertyId } : {}),
        ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
        ...(filters.requestId ? { requestId: filters.requestId } : {}),
        ...(filters.eventId ? { eventId: filters.eventId } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => this.toPublicSummary(row));
  }

  private async listDocumentsForContact(
    tenantId: string,
    contactId: string,
    filters: {
      propertyId?: string;
      ownerId?: string;
      requestId?: string;
      eventId?: string;
    },
  ) {
    const ownerIds = (
      await this.prisma.owner.findMany({
        where: { tenantId, contactId, deletedAt: null },
        select: { id: true },
      })
    ).map((owner) => owner.id);

    const allocationRequests =
      await this.prisma.propertyOwnershipRequest.findMany({
        where: { tenantId, requestType: 'allocation' },
        select: { id: true, payload: true },
      });

    const requestIds = allocationRequests
      .filter((request) => {
        const payload = request.payload as {
          allocations?: Array<{ contactId?: string }>;
        };
        return payload.allocations?.some(
          (allocation) => allocation.contactId === contactId,
        );
      })
      .map((request) => request.id);

    const accessFilters = [
      ...(ownerIds.length ? [{ ownerId: { in: ownerIds } }] : []),
      ...(requestIds.length ? [{ requestId: { in: requestIds } }] : []),
    ];

    if (!accessFilters.length) {
      return [];
    }

    const rows = await this.prisma.propertyOwnershipDocument.findMany({
      where: {
        tenantId,
        ...(filters.propertyId ? { propertyId: filters.propertyId } : {}),
        ...(filters.ownerId ? { ownerId: filters.ownerId } : {}),
        ...(filters.requestId ? { requestId: filters.requestId } : {}),
        ...(filters.eventId ? { eventId: filters.eventId } : {}),
        OR: accessFilters,
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => this.toPublicSummary(row));
  }

  async getDownloadableDocument(tenantId: string, documentId: string) {
    const row = await this.prisma.propertyOwnershipDocument.findFirst({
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

    return {
      stream: createReadStream(absolutePath),
      fileName: row.fileName,
      mimeType: row.mimeType ?? 'application/octet-stream',
    };
  }

  async getDownloadPayload(tenantId: string, documentId: string) {
    const row = await this.prisma.propertyOwnershipDocument.findFirst({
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

  toPublicSummary(row: {
    id: string;
    documentType: string;
    fileName: string;
    filePath: string;
    mimeType: string | null;
    fileSize: number | null;
    createdAt: Date;
    propertyId?: string;
    ownerId?: string | null;
    requestId?: string | null;
    eventId?: string | null;
  }) {
    return {
      id: row.id,
      documentType: row.documentType,
      documentLabel: getPropertyOwnershipDocumentLabel(row.documentType),
      fileName: row.fileName,
      url: `/${API_PREFIX}/uploads/property-ownership/${row.filePath.replace(/\\/g, '/')}`,
      downloadUrl: `/${API_PREFIX}/property-ownership/documents/${row.id}/download`,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      propertyId: row.propertyId,
      ownerId: row.ownerId ?? null,
      requestId: row.requestId ?? null,
      eventId: row.eventId ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toSummary(row: {
    id: string;
    documentType: string;
    fileName: string;
    filePath: string;
    mimeType: string | null;
    fileSize: number | null;
    createdAt: Date;
  }) {
    return {
      id: row.id,
      documentType: row.documentType,
      documentLabel: getPropertyOwnershipDocumentLabel(row.documentType),
      fileName: row.fileName,
      url: `/${API_PREFIX}/uploads/property-ownership/${row.filePath.replace(/\\/g, '/')}`,
      mimeType: row.mimeType,
      fileSize: row.fileSize,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
