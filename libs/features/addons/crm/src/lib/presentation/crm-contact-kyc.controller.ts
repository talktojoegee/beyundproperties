import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { CRM_PERMISSIONS } from '../crm.addon';
import {
  CrmContactDocumentService,
  UploadedContactDocumentFile,
} from '../application/crm-contact-document.service';

@Controller('crm/contacts/:contactId')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmContactKycController {
  constructor(private readonly documents: CrmContactDocumentService) {}

  @Get('documents')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  listDocuments(
    @CurrentTenant() tenant: TenantContextData,
    @Param('contactId', ParseUUIDPipe) contactId: string,
  ) {
    return this.documents
      .listDocuments(tenant.tenantId!, contactId)
      .then((documents) => ({ documents }));
  }

  @Post('documents')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  @UseInterceptors(
    FilesInterceptor('files', 20, {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadDocuments(
    @CurrentTenant() tenant: TenantContextData,
    @Param('contactId', ParseUUIDPipe) contactId: string,
    @UploadedFiles() files: UploadedContactDocumentFile[] = [],
    @Body('documentTypes') documentTypes: string | string[],
  ) {
    const types = Array.isArray(documentTypes)
      ? documentTypes
      : documentTypes
        ? [documentTypes]
        : [];

    return this.documents.uploadDocuments(tenant.tenantId!, {
      contactId,
      files: files ?? [],
      documentTypes: types,
    });
  }

  @Post('profile-picture')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  uploadProfilePicture(
    @CurrentTenant() tenant: TenantContextData,
    @Param('contactId', ParseUUIDPipe) contactId: string,
    @UploadedFile() file?: UploadedContactDocumentFile,
  ) {
    if (!file) {
      return { profilePictureUrl: null };
    }

    return this.documents.uploadProfilePicture(
      tenant.tenantId!,
      contactId,
      file,
    );
  }

  @Delete('profile-picture')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  removeProfilePicture(
    @CurrentTenant() tenant: TenantContextData,
    @Param('contactId', ParseUUIDPipe) contactId: string,
  ) {
    return this.documents.removeProfilePicture(tenant.tenantId!, contactId);
  }

  @Delete('documents/:documentId')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  removeDocument(
    @CurrentTenant() tenant: TenantContextData,
    @Param('contactId', ParseUUIDPipe) contactId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.documents.removeDocument(
      tenant.tenantId!,
      contactId,
      documentId,
    );
  }
}
