import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@saas/database';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import * as path from 'path';
import { canEditWorkflowRequest } from '../domain/workflow-transitions';

const MAX_ATTACHMENTS = 10;
const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
]);

export interface UploadedWorkflowAttachmentFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalname: string;
}

@Injectable()
export class WorkflowAttachmentService {
  private readonly uploadRoot = path.join(process.cwd(), 'uploads', 'workflow');

  constructor(private readonly prisma: PrismaService) {}

  async uploadAttachments(
    tenantId: string,
    requestId: string,
    userId: string,
    files: UploadedWorkflowAttachmentFile[],
  ) {
    if (!files.length) {
      return [];
    }

    const request = await this.requireEditableRequest(tenantId, requestId, userId);
    const existingCount = await this.prisma.workflowAttachment.count({
      where: { requestId: request.id },
    });

    if (existingCount + files.length > MAX_ATTACHMENTS) {
      throw new BadRequestException(
        `You can attach at most ${MAX_ATTACHMENTS} files per request`,
      );
    }

    const targetDir = path.join(this.uploadRoot, tenantId, request.id);
    await mkdir(targetDir, { recursive: true });

    const created = [];

    for (const file of files) {
      this.assertAllowedFile(file);

      const safeName = this.sanitizeFileName(file.originalname);
      const storedName = `${randomUUID()}-${safeName}`;
      const absolutePath = path.join(targetDir, storedName);
      const relativePath = path.join('uploads', 'workflow', tenantId, request.id, storedName);

      await writeFile(absolutePath, file.buffer);

      const row = await this.prisma.workflowAttachment.create({
        data: {
          requestId: request.id,
          fileName: safeName,
          filePath: relativePath,
          mimeType: file.mimetype,
          fileSize: file.size,
        },
      });

      created.push({
        id: row.id,
        fileName: row.fileName,
        filePath: row.filePath,
        mimeType: row.mimeType,
        fileSize: row.fileSize,
        mediaFileId: row.mediaFileId,
        createdAt: row.createdAt.toISOString(),
      });
    }

    return created;
  }

  async deleteAttachment(
    tenantId: string,
    requestId: string,
    attachmentId: string,
    userId: string,
  ) {
    await this.requireEditableRequest(tenantId, requestId, userId);

    const attachment = await this.prisma.workflowAttachment.findFirst({
      where: { id: attachmentId, requestId },
    });

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    await this.prisma.workflowAttachment.delete({ where: { id: attachmentId } });
    return { message: 'Attachment removed' };
  }

  private async requireEditableRequest(
    tenantId: string,
    requestId: string,
    userId: string,
  ) {
    const request = await this.prisma.workflowRequest.findFirst({
      where: { id: requestId, tenantId },
      include: {
        requester: { select: { userId: true } },
      },
    });

    if (!request) {
      throw new NotFoundException('Workflow request not found');
    }

    if (request.requester.userId !== userId) {
      throw new BadRequestException('Only the requester can manage attachments');
    }

    if (!canEditWorkflowRequest(request.status)) {
      throw new BadRequestException(
        'Attachments can only be changed on draft or returned requests',
      );
    }

    return request;
  }

  private assertAllowedFile(file: UploadedWorkflowAttachmentFile) {
    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      throw new BadRequestException('Each attachment must be 10 MB or smaller');
    }

    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        'Unsupported file type. Use PDF, images, Word, Excel, or plain text.',
      );
    }
  }

  private sanitizeFileName(name: string) {
    const base = path.basename(name).replace(/[^\w.\-()+\s]/g, '_').trim();
    return base || 'attachment';
  }
}
