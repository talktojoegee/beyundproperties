import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import {
  ADDON_SLUGS,
  PERMISSIONS,
  PROPERTY_OWNERSHIP_DOCUMENT_GROUPS,
} from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  allocatePropertyContactsSchema,
  allocatePropertyOwnerSchema,
  createPropertyOwnershipDeallocationRequestSchema,
  createPropertyOwnershipTransferRequestSchema,
  listPropertyOwnershipAuditLogsSchema,
  listPropertyOwnershipDocumentsSchema,
  listPropertyOwnershipHistorySchema,
  listPropertyOwnershipRequestsSchema,
  paginationSchema,
  reviewPropertyOwnershipRequestSchema,
  transferPropertyOwnershipSchema,
  updatePropertyAllocationSchema,
} from '@saas/validation';
import { PropertyOwnershipAuditService } from '../application/property-ownership-audit.service';
import {
  PropertyOwnershipDocumentService,
  UploadedOwnershipDocumentFile,
} from '../application/property-ownership-document.service';
import { PropertyOwnershipRequestService } from '../application/property-ownership-request.service';
import { PropertyOwnershipService } from '../application/property-ownership.service';

@Controller('property-ownership')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROPERTIES)
export class PropertyOwnershipController {
  constructor(
    private readonly ownership: PropertyOwnershipService,
    private readonly requests: PropertyOwnershipRequestService,
    private readonly audit: PropertyOwnershipAuditService,
    private readonly documents: PropertyOwnershipDocumentService,
  ) {}

  @Get('overview')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.ownership.getOverview(tenant.tenantId!);
  }

  @Get('records')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listRecords(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ownership.listRecords(
      tenant.tenantId!,
      paginationSchema.parse(query),
    );
  }

  @Get('history')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listHistory(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ownership.listHistory(
      tenant.tenantId!,
      listPropertyOwnershipHistorySchema.parse(query),
    );
  }

  @Get('audit-logs')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listAuditLogs(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.audit.list(
      tenant.tenantId!,
      listPropertyOwnershipAuditLogsSchema.parse(query),
    );
  }

  @Get('records/grouped')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listRecordsGrouped(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ownership.listRecordsGrouped(
      tenant.tenantId!,
      paginationSchema.parse(query),
    );
  }

  @Get('co-ownership')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listCoOwnership(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ownership.listCoOwnership(
      tenant.tenantId!,
      paginationSchema.parse(query),
    );
  }

  @Get('document-types')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  documentTypes() {
    return PROPERTY_OWNERSHIP_DOCUMENT_GROUPS;
  }

  @Get('documents')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listDocuments(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const filters = listPropertyOwnershipDocumentsSchema.parse(query);
    return this.documents.listDocuments(tenant.tenantId!, filters).then(
      (documents) => ({ documents }),
    );
  }

  @Get('documents/:documentId/download')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  downloadDocument(
    @CurrentTenant() tenant: TenantContextData,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.documents.getDownloadPayload(tenant.tenantId!, documentId);
  }

  @Get('requests')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listRequests(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.requests.list(
      tenant.tenantId!,
      listPropertyOwnershipRequestsSchema.parse(query),
    );
  }

  @Get('requests/pending')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  listPendingRequests(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.requests.list(
      tenant.tenantId!,
      listPropertyOwnershipRequestsSchema.parse({
        ...query,
        pendingApprovals: 'true',
      }),
    );
  }

  @Get('requests/:requestId')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  getRequest(
    @CurrentTenant() tenant: TenantContextData,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ) {
    return this.requests.getById(tenant.tenantId!, requestId);
  }

  @Post('requests/allocation')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  @UseInterceptors(
    FilesInterceptor('files', 20, {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  submitAllocationRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body('payload') payload: string,
    @Body('documentTypes') documentTypesRaw: string | string[] | undefined,
    @UploadedFiles() files: UploadedOwnershipDocumentFile[] = [],
  ) {
    const parsed = allocatePropertyContactsSchema.parse(JSON.parse(payload));
    const documentTypes = Array.isArray(documentTypesRaw)
      ? documentTypesRaw
      : documentTypesRaw
        ? [documentTypesRaw]
        : [];

    return this.requests.submitAllocationRequest(
      tenant.tenantId!,
      user.userId,
      parsed,
      files ?? [],
      documentTypes,
    );
  }

  @Post('requests/deallocation')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  submitDeallocationRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createPropertyOwnershipDeallocationRequestSchema))
    body: ReturnType<typeof createPropertyOwnershipDeallocationRequestSchema.parse>,
  ) {
    return this.requests.submitDeallocationRequest(
      tenant.tenantId!,
      user.userId,
      body,
    );
  }

  @Post('requests/transfer')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  submitTransferRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createPropertyOwnershipTransferRequestSchema))
    body: ReturnType<typeof createPropertyOwnershipTransferRequestSchema.parse>,
  ) {
    return this.requests.submitTransferRequest(
      tenant.tenantId!,
      user.userId,
      body,
    );
  }

  @Patch('requests/:requestId/review')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  reviewRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body(ZodBody(reviewPropertyOwnershipRequestSchema))
    body: ReturnType<typeof reviewPropertyOwnershipRequestSchema.parse>,
  ) {
    return this.requests.review(
      tenant.tenantId!,
      requestId,
      user.userId,
      body,
    );
  }

  @Patch('requests/:requestId/cancel')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  cancelRequest(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ) {
    return this.requests.cancel(tenant.tenantId!, requestId, user.userId);
  }

  @Get('contacts/:contactId/properties')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  contactProperties(
    @CurrentTenant() tenant: TenantContextData,
    @Param('contactId', ParseUUIDPipe) contactId: string,
  ) {
    return this.requests.getContactProperties(tenant.tenantId!, contactId);
  }

  @Get('contacts/:contactId/documents')
  @RequirePermissions(PERMISSIONS.PROPERTY_READ)
  contactDocuments(
    @CurrentTenant() tenant: TenantContextData,
    @Param('contactId', ParseUUIDPipe) contactId: string,
  ) {
    return this.requests.getContactDocuments(tenant.tenantId!, contactId);
  }

  @Post('allocate')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  allocate(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(allocatePropertyOwnerSchema))
    body: ReturnType<typeof allocatePropertyOwnerSchema.parse>,
  ) {
    return this.ownership.allocate(tenant.tenantId!, body);
  }

  @Post('allocate-contacts')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  allocateContacts(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(allocatePropertyContactsSchema))
    body: ReturnType<typeof allocatePropertyContactsSchema.parse>,
  ) {
    return this.ownership.allocateFromContacts(tenant.tenantId!, body);
  }

  @Post('allocate-with-documents')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  @UseInterceptors(
    FilesInterceptor('files', 20, {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  allocateWithDocuments(
    @CurrentTenant() tenant: TenantContextData,
    @Body('payload') payload: string,
    @Body('documentTypes') documentTypesRaw: string | string[] | undefined,
    @UploadedFiles() files: UploadedOwnershipDocumentFile[] = [],
  ) {
    const parsed = allocatePropertyContactsSchema.parse(JSON.parse(payload));
    const documentTypes = Array.isArray(documentTypesRaw)
      ? documentTypesRaw
      : documentTypesRaw
        ? [documentTypesRaw]
        : [];

    return this.ownership.allocateFromContactsWithDocuments(
      tenant.tenantId!,
      parsed,
      files ?? [],
      documentTypes,
    );
  }

  @Patch('properties/:propertyId/owners/:ownerId')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  updateAllocation(
    @CurrentTenant() tenant: TenantContextData,
    @Param('propertyId', ParseUUIDPipe) propertyId: string,
    @Param('ownerId', ParseUUIDPipe) ownerId: string,
    @Body(ZodBody(updatePropertyAllocationSchema))
    body: ReturnType<typeof updatePropertyAllocationSchema.parse>,
  ) {
    return this.ownership.updateAllocation(
      tenant.tenantId!,
      propertyId,
      ownerId,
      body,
    );
  }

  @Delete('properties/:propertyId/owners/:ownerId')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  removeAllocation(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('propertyId', ParseUUIDPipe) propertyId: string,
    @Param('ownerId', ParseUUIDPipe) ownerId: string,
  ) {
    return this.requests.submitDeallocationRequest(
      tenant.tenantId!,
      user.userId,
      { propertyId, ownerId },
    );
  }

  @Post('transfer')
  @RequirePermissions(PERMISSIONS.PROPERTY_UPDATE)
  transfer(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createPropertyOwnershipTransferRequestSchema))
    body: ReturnType<typeof createPropertyOwnershipTransferRequestSchema.parse>,
  ) {
    return this.requests.submitTransferRequest(
      tenant.tenantId!,
      user.userId,
      body,
    );
  }
}
