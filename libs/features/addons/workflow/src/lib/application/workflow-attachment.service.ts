import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectStorageService, PrismaService } from '@saas/database';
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  async uploadAttachments(
    tenantId: string,
    requestId: string,
    userId: string,
    files: UploadedWorkflowAttachmentFile[],
  ) {
    if (!files.length) {
      return [];
    }

    const request = await this.requireEditableRequest(
      tenantId,
      requestId,
      userId,
    );
    const existingCount = await this.prisma.workflowAttachment.count({
      where: { requestId: request.id },
    });

    if (existingCount + files.length > MAX_ATTACHMENTS) {
      throw new BadRequestException(
        `You can attach at most ${MAX_ATTACHMENTS} files per request`,
      );
    }

    const created = [];

    for (const file of files) {
      this.assertAllowedFile(file);

      const safeName = this.sanitizeFileName(file.originalname);

      const stored = await this.objectStorage.putTenantObject(
        tenantId,
        'workflow',
        {
          buffer: file.buffer,
          contentType: file.mimetype,
          originalName: safeName,
        },
        {
          extraSegments: [request.id],
        },
      );

      const row = await this.prisma.workflowAttachment.create({
        data: {
          requestId: request.id,
          fileName: safeName,
          filePath: stored.filePath,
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

    await this.prisma.workflowAttachment.delete({
      where: { id: attachmentId },
    });
    if (this.objectStorage.isS3FilePath(attachment.filePath)) {
      await this.objectStorage.deleteObject(attachment.filePath);
    }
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
      throw new BadRequestException(
        'Only the requester can manage attachments',
      );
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
    const base = name
      .replace(/^.*[\\/]/, '')
      .replace(/[^\w.\-()+\s]/g, '_')
      .trim();
    return base || 'attachment';
  }
}
