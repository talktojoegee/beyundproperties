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
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ZodBody } from '@saas/backend-core';
import { CurrentUser } from '@saas/auth';
import { ADDON_SLUGS, MAX_CRM_PRODUCT_IMAGES } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createCrmProductCategorySchema,
  createCrmProductSchema,
  createCrmStockMovementSchema,
  listCrmInventoryAlertsSchema,
  listCrmProductCategoriesSchema,
  listCrmProductsSchema,
  listCrmStockMovementsSchema,
  updateCrmProductCategorySchema,
  updateCrmProductSchema,
} from '@saas/validation';
import { CRM_PERMISSIONS } from '../crm.addon';
import { CrmInventoryService } from '../application/crm-inventory.service';
import {
  CrmProductImageService,
  UploadedProductFile,
} from '../application/crm-product-image.service';

@Controller('crm/inventory')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CRM)
export class CrmInventoryController {
  constructor(
    private readonly inventory: CrmInventoryService,
    private readonly productImages: CrmProductImageService,
  ) {}

  @Get('stats')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  stats(@CurrentTenant() tenant: TenantContextData) {
    return this.inventory.getStats(tenant.tenantId!);
  }

  @Get('products')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  listProducts(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmProductsSchema.parse(query);
    return this.inventory.listProducts(tenant.tenantId!, parsed);
  }

  @Get('products/:id')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  getProduct(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.inventory.getProduct(tenant.tenantId!, id);
  }

  @Post('products')
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  createProduct(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmProductSchema))
    body: ReturnType<typeof createCrmProductSchema.parse>,
  ) {
    return this.inventory.createProduct(tenant.tenantId!, body);
  }

  @Patch('products/:id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  updateProduct(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmProductSchema))
    body: ReturnType<typeof updateCrmProductSchema.parse>,
  ) {
    return this.inventory.updateProduct(tenant.tenantId!, id, body);
  }

  @Delete('products/:id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  removeProduct(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.inventory.removeProduct(tenant.tenantId!, id);
  }

  @Get('categories')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  listCategories(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmProductCategoriesSchema.parse(query);
    return this.inventory.listCategories(tenant.tenantId!, parsed);
  }

  @Post('categories')
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  createCategory(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createCrmProductCategorySchema))
    body: ReturnType<typeof createCrmProductCategorySchema.parse>,
  ) {
    return this.inventory.createCategory(tenant.tenantId!, body);
  }

  @Patch('categories/:id')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  updateCategory(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCrmProductCategorySchema))
    body: ReturnType<typeof updateCrmProductCategorySchema.parse>,
  ) {
    return this.inventory.updateCategory(tenant.tenantId!, id, body);
  }

  @Delete('categories/:id')
  @RequirePermissions(CRM_PERMISSIONS.DELETE)
  removeCategory(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.inventory.removeCategory(tenant.tenantId!, id);
  }

  @Get('movements')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  listMovements(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmStockMovementsSchema.parse(query);
    return this.inventory.listMovements(tenant.tenantId!, parsed);
  }

  @Post('movements')
  @RequirePermissions(CRM_PERMISSIONS.CREATE)
  createMovement(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCrmStockMovementSchema))
    body: ReturnType<typeof createCrmStockMovementSchema.parse>,
  ) {
    return this.inventory.createMovement(
      tenant.tenantId!,
      body,
      user.membershipId,
    );
  }

  @Get('alerts')
  @RequirePermissions(CRM_PERMISSIONS.READ)
  listAlerts(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCrmInventoryAlertsSchema.parse(query);
    return this.inventory.listAlerts(tenant.tenantId!, parsed);
  }

  @Patch('alerts/:id/acknowledge')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  acknowledgeAlert(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.inventory.acknowledgeAlert(tenant.tenantId!, id);
  }

  @Post('products/:id/images')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  @UseInterceptors(
    FilesInterceptor('images', MAX_CRM_PRODUCT_IMAGES, {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  uploadProductImages(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFiles() files: UploadedProductFile[],
  ) {
    return this.productImages.uploadImages(tenant.tenantId!, id, files ?? []);
  }

  @Post('products/:id/download-file')
  @RequirePermissions(CRM_PERMISSIONS.UPDATE)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  uploadProductDownloadFile(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: UploadedProductFile,
  ) {
    return this.productImages.uploadDownloadFile(tenant.tenantId!, id, file);
  }
}
