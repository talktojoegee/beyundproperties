import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import {
  ADDON_SLUGS,
  CRM_CONTACT_IMPORT_COLUMNS,
  CRM_CONTACT_IMPORT_EXAMPLE,
  CRM_CONTACT_KYC_DOCUMENT_OPTIONS,
  CRM_MEANS_OF_IDENTIFICATION,
} from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  bulkImportCrmContactsSchema,
  createCrmContactSchema,
  listCrmContactsSchema,
  updateCrmContactSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmContactDocumentService } from '../application/crm-contact-document.service';
import { CrmContactService } from '../application/crm-contact.service';

@Controller('crm/contacts')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmContactsController {
  constructor(
    private readonly contacts: CrmContactService,
    private readonly documents: CrmContactDocumentService,
  ) {}

  @Get()
  @RequirePermissions(CRM_PERMISSIONS.READ)
  list(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmContactsSchema.parse(query);
    return this.contacts.list(tenant.tenantId!, parsed);
  }

  @Get('stats')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  stats(@CurrentTenant() tenant: TenantContextData) {
    return this.contacts.getStats(tenant.tenantId!);
  }

  @Get('import/template')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  importTemplate() {
    return {
      columns: CRM_CONTACT_IMPORT_COLUMNS,
      example: CRM_CONTACT_IMPORT_EXAMPLE,
      csv: [CRM_CONTACT_IMPORT_COLUMNS.join(','), CRM_CONTACT_IMPORT_EXAMPLE.join(',')].join('\n'),
    };
  }

  @Post('import')
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  bulkImport(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(bulkImportCrmContactsSchema))
    body: ReturnType<typeof bulkImportCrmContactsSchema.parse>,
  ) {
    return this.contacts.bulkImport(tenant.tenantId!, body.rows);
  }

  @Get('kyc/options')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  kycOptions() {
    return {
      meansOfIdentification: CRM_MEANS_OF_IDENTIFICATION,
      documentTypes: CRM_CONTACT_KYC_DOCUMENT_OPTIONS,
    };
  }

  @Get('documents/:documentId/download')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  downloadDocument(
    @CurrentTenant() tenant: TenantContextData,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.documents.getDownloadPayload(tenant.tenantId!, documentId);
  }

  @Get(':id')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  getById(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contacts.getById(tenant.tenantId!, id);
  }

  @Post()
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  create(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmContactSchema))
    body: ReturnType<typeof createCrmContactSchema.parse>,
  ) {
    return this.contacts.create(tenant.tenantId!, body);
  }

  @Patch(':id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  update(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmContactSchema))
    body: ReturnType<typeof updateCrmContactSchema.parse>,
  ) {
    return this.contacts.update(tenant.tenantId!, id, body);
  }

  @Post(':id/archive')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  archive(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contacts.archive(tenant.tenantId!, id);
  }
}
