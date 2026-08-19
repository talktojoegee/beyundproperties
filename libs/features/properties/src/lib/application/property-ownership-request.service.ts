import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  AllocatePropertyContactsInput,
  CreatePropertyOwnershipDeallocationRequestInput,
  CreatePropertyOwnershipTransferRequestInput,
  ListPropertyOwnershipRequestsInput,
  ReviewPropertyOwnershipRequestInput,
  TransferPropertyOwnershipInput,
  UpdatePropertyAllocationInput,
} from '@saas/validation';
import { PropertyOwnershipAuditService } from './property-ownership-audit.service';
import {
  PropertyOwnershipDocumentService,
  UploadedOwnershipDocumentFile,
} from './property-ownership-document.service';
import { PropertyOwnershipService } from './property-ownership.service';

type RequestRow = {
  id: string;
  tenantId: string;
  propertyId: string;
  requestType: 'allocation' | 'deallocation' | 'update' | 'transfer';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  requestedByUserId: string;
  reviewedByUserId: string | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  payload: unknown;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  property: { id: string; name: string; propertyCode: string | null };
  requester: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
  };
  reviewer: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
  } | null;
  documents: Array<{
    id: string;
    documentType: string;
    fileName: string;
    filePath: string;
    mimeType: string | null;
    fileSize: number | null;
    createdAt: Date;
  }>;
};

@Injectable()
export class PropertyOwnershipRequestService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ownership: PropertyOwnershipService,
    private readonly documents: PropertyOwnershipDocumentService,
    private readonly audit: PropertyOwnershipAuditService,
  ) {}

  async list(tenantId: string, query: ListPropertyOwnershipRequestsInput) {
    const where = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.requestType ? { requestType: query.requestType } : {}),
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(query.pendingApprovals ? { status: 'pending' as const } : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.propertyOwnershipRequest.count({ where }),
      this.prisma.propertyOwnershipRequest.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: this.requestInclude(),
      }),
    ]);

    return {
      data: rows.map((row) => this.toSummary(row)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getById(tenantId: string, requestId: string) {
    const row = await this.prisma.propertyOwnershipRequest.findFirst({
      where: { id: requestId, tenantId },
      include: this.requestInclude(),
    });
    if (!row) {
      throw new NotFoundException('Ownership request not found');
    }
    const detail = this.toDetail(row);
    if (row.requestType === 'allocation') {
      const payload = row.payload as AllocatePropertyContactsInput;
      const contactIds = payload.allocations?.map((item) => item.contactId) ?? [];
      const contacts = contactIds.length
        ? await this.prisma.crmContact.findMany({
            where: { tenantId, id: { in: contactIds }, deletedAt: null },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          })
        : [];
      const contactById = new Map(contacts.map((contact) => [contact.id, contact]));
      return {
        ...detail,
        allocationContacts: payload.allocations.map((allocation) => {
          const contact = contactById.get(allocation.contactId);
          return {
            contactId: allocation.contactId,
            contactName: contact
              ? `${contact.firstName} ${contact.lastName}`.trim()
              : 'Unknown contact',
            email: contact?.email ?? null,
            ownershipPct: allocation.ownershipPct,
          };
        }),
      };
    }
    if (row.requestType === 'transfer') {
      const payload = row.payload as TransferPropertyOwnershipInput;
      const owners = await this.prisma.owner.findMany({
        where: {
          tenantId,
          id: { in: [payload.fromOwnerId, payload.toOwnerId] },
          deletedAt: null,
        },
        select: { id: true, firstName: true, lastName: true },
      });
      const ownerById = new Map(owners.map((owner) => [owner.id, owner]));
      const fromOwner = ownerById.get(payload.fromOwnerId);
      const toOwner = ownerById.get(payload.toOwnerId);
      return {
        ...detail,
        transferDetails: {
          fromOwnerId: payload.fromOwnerId,
          fromOwnerName: fromOwner
            ? `${fromOwner.firstName} ${fromOwner.lastName}`.trim()
            : 'Unknown owner',
          toOwnerId: payload.toOwnerId,
          toOwnerName: toOwner
            ? `${toOwner.firstName} ${toOwner.lastName}`.trim()
            : 'Unknown owner',
          ownershipPct: payload.ownershipPct,
        },
      };
    }
    return detail;
  }

  async submitAllocationRequest(
    tenantId: string,
    requestedByUserId: string,
    input: AllocatePropertyContactsInput,
    files: UploadedOwnershipDocumentFile[],
    documentTypes: string[],
  ) {
    await this.ownership.validateAllocationRequest(tenantId, input);

    const request = await this.prisma.propertyOwnershipRequest.create({
      data: {
        tenantId,
        propertyId: input.propertyId,
        requestType: 'allocation',
        status: 'pending',
        requestedByUserId,
        payload: {
          allocations: input.allocations,
        },
        notes: input.notes ?? null,
      },
      include: this.requestInclude(),
    });

    const uploadedDocuments = files.length
      ? await this.documents.uploadDocuments(tenantId, {
          propertyId: input.propertyId,
          requestId: request.id,
          files,
          documentTypes,
        })
      : [];

    await this.audit.log({
      tenantId,
      propertyId: input.propertyId,
      requestId: request.id,
      actorUserId: requestedByUserId,
      action: 'request_submitted',
      summary: `Submitted allocation request for ${input.allocations.length} contact${input.allocations.length === 1 ? '' : 's'}`,
      metadata: {
        requestType: 'allocation',
        allocations: input.allocations,
      },
    });

    return {
      ...this.toDetail({
        ...request,
        documents: uploadedDocuments.map((doc) => ({
          id: doc.id,
          documentType: doc.documentType,
          fileName: doc.fileName,
          filePath: doc.url.replace(/^.*\/uploads\/property-ownership\//, ''),
          mimeType: doc.mimeType,
          fileSize: doc.fileSize,
          createdAt: new Date(doc.createdAt),
        })),
      }),
      documents: uploadedDocuments,
    };
  }

  async submitDeallocationRequest(
    tenantId: string,
    requestedByUserId: string,
    input: CreatePropertyOwnershipDeallocationRequestInput,
  ) {
    await this.ownership.requireAllocationRecord(
      tenantId,
      input.propertyId,
      input.ownerId,
    );

    const request = await this.prisma.propertyOwnershipRequest.create({
      data: {
        tenantId,
        propertyId: input.propertyId,
        requestType: 'deallocation',
        status: 'pending',
        requestedByUserId,
        payload: { ownerId: input.ownerId },
        notes: input.notes ?? null,
      },
      include: this.requestInclude(),
    });

    await this.audit.log({
      tenantId,
      propertyId: input.propertyId,
      ownerId: input.ownerId,
      requestId: request.id,
      actorUserId: requestedByUserId,
      action: 'request_submitted',
      summary: 'Submitted deallocation request',
      metadata: { requestType: 'deallocation', ownerId: input.ownerId },
    });

    return this.toDetail(request);
  }

  async submitTransferRequest(
    tenantId: string,
    requestedByUserId: string,
    input: CreatePropertyOwnershipTransferRequestInput,
  ) {
    const fromOwner = await this.prisma.owner.findFirst({
      where: { id: input.fromOwnerId, tenantId, deletedAt: null },
      select: { id: true, contactId: true },
    });

    if (!fromOwner) {
      throw new NotFoundException('Source owner not found');
    }

    if (fromOwner.contactId === input.toContactId) {
      throw new BadRequestException(
        'Cannot transfer ownership to the same contact',
      );
    }

    let toOwnerId: string;

    if (input.toContactId) {
      const toOwner = await this.ownership.resolveOwnerFromContact(
        tenantId,
        input.toContactId,
      );
      toOwnerId = toOwner.id;
    } else if (input.toOwnerId) {
      toOwnerId = input.toOwnerId;
    } else {
      throw new BadRequestException('Recipient contact or owner is required');
    }

    if (toOwnerId === input.fromOwnerId) {
      throw new BadRequestException('Cannot transfer ownership to the same owner');
    }

    const transferInput: TransferPropertyOwnershipInput = {
      propertyId: input.propertyId,
      fromOwnerId: input.fromOwnerId,
      toOwnerId,
      ownershipPct: input.ownershipPct,
      notes: input.notes,
    };

    await this.ownership.validateTransferRequest(tenantId, transferInput);

    const request = await this.prisma.propertyOwnershipRequest.create({
      data: {
        tenantId,
        propertyId: input.propertyId,
        requestType: 'transfer',
        status: 'pending',
        requestedByUserId,
        payload: transferInput,
        notes: input.notes ?? null,
      },
      include: this.requestInclude(),
    });

    await this.audit.log({
      tenantId,
      propertyId: input.propertyId,
      requestId: request.id,
      actorUserId: requestedByUserId,
      action: 'request_submitted',
      summary: 'Submitted ownership transfer request',
      metadata: {
        requestType: 'transfer',
        fromOwnerId: input.fromOwnerId,
        toOwnerId,
        toContactId: input.toContactId ?? null,
        ownershipPct: input.ownershipPct,
      },
    });

    return this.toDetail(request);
  }

  async review(
    tenantId: string,
    requestId: string,
    reviewerUserId: string,
    input: ReviewPropertyOwnershipRequestInput,
  ) {
    const request = await this.prisma.propertyOwnershipRequest.findFirst({
      where: { id: requestId, tenantId },
      include: this.requestInclude(),
    });

    if (!request) {
      throw new NotFoundException('Ownership request not found');
    }

    if (request.status !== 'pending') {
      throw new BadRequestException('Only pending requests can be reviewed');
    }

    if (input.status === 'rejected') {
      const updated = await this.prisma.propertyOwnershipRequest.update({
        where: { id: request.id },
        data: {
          status: 'rejected',
          reviewedByUserId: reviewerUserId,
          reviewedAt: new Date(),
          rejectionReason: input.rejectionReason ?? null,
        },
        include: this.requestInclude(),
      });

      await this.audit.log({
        tenantId,
        propertyId: request.propertyId,
        requestId: request.id,
        actorUserId: reviewerUserId,
        action: 'request_rejected',
        summary: 'Rejected ownership request',
        metadata: {
          requestType: request.requestType,
          rejectionReason: input.rejectionReason ?? null,
        },
      });

      return this.toDetail(updated);
    }

    if (input.status !== 'approved') {
      throw new BadRequestException('Invalid review status');
    }

    const context = {
      actorUserId: reviewerUserId,
      requestId: request.id,
    };

    let result: unknown;

    switch (request.requestType) {
      case 'allocation': {
        const payload = request.payload as AllocatePropertyContactsInput;
        const records = await this.ownership.allocateFromContacts(
          tenantId,
          {
            propertyId: request.propertyId,
            allocations: payload.allocations,
            notes: request.notes ?? undefined,
          },
          context,
        );
        const primaryEventId = records[0]?.eventId;
        if (primaryEventId && request.documents.length) {
          await this.prisma.propertyOwnershipDocument.updateMany({
            where: {
              tenantId,
              requestId: request.id,
            },
            data: {
              eventId: primaryEventId,
              ownerId: records[0]?.ownerId ?? null,
            },
          });
        }
        result = { records };
        break;
      }
      case 'deallocation': {
        const payload = request.payload as { ownerId: string };
        result = await this.ownership.removeAllocation(
          tenantId,
          request.propertyId,
          payload.ownerId,
          request.notes ?? undefined,
          context,
        );
        break;
      }
      case 'update': {
        const payload = request.payload as {
          ownerId: string;
          ownershipPct: number;
        };
        result = await this.ownership.updateAllocation(
          tenantId,
          request.propertyId,
          payload.ownerId,
          {
            ownershipPct: payload.ownershipPct,
            notes: request.notes ?? undefined,
          },
          context,
        );
        break;
      }
      case 'transfer': {
        result = await this.ownership.transfer(
          tenantId,
          request.payload as TransferPropertyOwnershipInput,
          context,
        );
        break;
      }
      default:
        throw new BadRequestException('Unsupported request type');
    }

    const updated = await this.prisma.propertyOwnershipRequest.update({
      where: { id: request.id },
      data: {
        status: 'approved',
        reviewedByUserId: reviewerUserId,
        reviewedAt: new Date(),
      },
      include: this.requestInclude(),
    });

    await this.audit.log({
      tenantId,
      propertyId: request.propertyId,
      requestId: request.id,
      actorUserId: reviewerUserId,
      action: 'request_approved',
      summary: `Approved ${request.requestType} request`,
      metadata: { requestType: request.requestType },
    });

    return {
      ...this.toDetail(updated),
      result,
    };
  }

  async cancel(tenantId: string, requestId: string, actorUserId: string) {
    const request = await this.prisma.propertyOwnershipRequest.findFirst({
      where: { id: requestId, tenantId },
      include: this.requestInclude(),
    });

    if (!request) {
      throw new NotFoundException('Ownership request not found');
    }

    if (request.status !== 'pending') {
      throw new BadRequestException('Only pending requests can be cancelled');
    }

    const updated = await this.prisma.propertyOwnershipRequest.update({
      where: { id: request.id },
      data: { status: 'cancelled' },
      include: this.requestInclude(),
    });

    await this.audit.log({
      tenantId,
      propertyId: request.propertyId,
      requestId: request.id,
      actorUserId,
      action: 'request_cancelled',
      summary: `Cancelled ${request.requestType} request`,
      metadata: { requestType: request.requestType },
    });

    return this.toDetail(updated);
  }

  async getContactProperties(tenantId: string, contactId: string) {
    const contact = await this.prisma.crmContact.findFirst({
      where: { id: contactId, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!contact) {
      throw new NotFoundException('CRM contact not found');
    }

    const owners = await this.prisma.owner.findMany({
      where: { tenantId, contactId, deletedAt: null },
      include: {
        properties: {
          include: {
            property: {
              select: {
                id: true,
                name: true,
                propertyCode: true,
                city: true,
                state: true,
                status: true,
              },
            },
          },
        },
      },
    });

    const properties = owners.flatMap((owner) =>
      owner.properties.map((record) => ({
        propertyId: record.property.id,
        propertyName: record.property.name,
        propertyCode: record.property.propertyCode,
        city: record.property.city,
        state: record.property.state,
        status: record.property.status,
        ownershipPct: record.ownershipPct.toString(),
        allocatedAt: record.allocatedAt.toISOString(),
        ownerId: owner.id,
      })),
    );

    return { contactId, properties };
  }

  async getContactDocuments(tenantId: string, contactId: string) {
    const documents = await this.documents.listDocuments(tenantId, {
      contactId,
    });

    return { contactId, documents };
  }

  private requestInclude() {
    return {
      property: {
        select: { id: true, name: true, propertyCode: true },
      },
      requester: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      reviewer: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      documents: true,
    } as const;
  }

  private toSummary(row: RequestRow) {
    return {
      id: row.id,
      propertyId: row.propertyId,
      propertyName: row.property.name,
      propertyCode: row.property.propertyCode,
      requestType: row.requestType,
      status: row.status,
      notes: row.notes,
      rejectionReason: row.rejectionReason,
      documentCount: row.documents.length,
      requestedBy: this.userLabel(row.requester),
      reviewedBy: row.reviewer ? this.userLabel(row.reviewer) : null,
      reviewedAt: row.reviewedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toDetail(row: RequestRow) {
    const payload = row.payload as Record<string, unknown>;
    return {
      ...this.toSummary(row),
      payload,
      requestedByUserId: row.requestedByUserId,
      reviewedByUserId: row.reviewedByUserId,
      documents: row.documents.map((doc) =>
        this.documents.toPublicSummary(doc),
      ),
    };
  }

  private userLabel(user: {
    firstName: string | null;
    lastName: string | null;
    email: string;
  }) {
    const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
    return name || user.email;
  }
}
