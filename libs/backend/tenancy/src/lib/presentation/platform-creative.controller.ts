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
} from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { SkipTenant } from '../decorators/tenant.decorators';
import { PlatformCreativeService } from '../services/platform-creative.service';
import { RequireAdminPermissions } from '@saas/permissions';
import { PERMISSIONS } from '@saas/constants';
import {
  createModelAspectRatioSchema,
  createModelFamilySchema,
  createModelFeatureSchema,
  createModelProviderSchema,
  createModelRegistryEntrySchema,
  createModelResolutionSchema,
  listModelAspectRatiosSchema,
  listModelFamiliesSchema,
  listModelFeaturesSchema,
  listModelProvidersSchema,
  listModelRegistryEntriesSchema,
  listModelResolutionsSchema,
  listPlatformGenerationJobsSchema,
  platformGenerationJobStatsSchema,
  updateModelAspectRatioSchema,
  updateModelFamilySchema,
  updateModelFeatureSchema,
  updateModelProviderSchema,
  updateModelRegistryEntrySchema,
  updateModelResolutionSchema,
} from '@saas/validation';

@Controller('platform/model-features')
@SkipTenant()
export class PlatformModelFeaturesController {
  constructor(private readonly creative: PlatformCreativeService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  list(@Query() query: Record<string, string>) {
    return this.creative.listFeatures(listModelFeaturesSchema.parse(query));
  }

  @Get('all')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  listAll() {
    return this.creative.listAllFeatures();
  }

  @Post()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  create(
    @Body(ZodBody(createModelFeatureSchema))
    body: ReturnType<typeof createModelFeatureSchema.parse>,
  ) {
    return this.creative.createFeature(body);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateModelFeatureSchema))
    body: ReturnType<typeof updateModelFeatureSchema.parse>,
  ) {
    return this.creative.updateFeature(id, body);
  }

  @Delete(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.removeFeature(id);
  }
}

@Controller('platform/model-families')
@SkipTenant()
export class PlatformModelFamiliesController {
  constructor(private readonly creative: PlatformCreativeService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  list(@Query() query: Record<string, string>) {
    return this.creative.listFamilies(listModelFamiliesSchema.parse(query));
  }

  @Get('all')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  listAll() {
    return this.creative.listAllFamilies();
  }

  @Post()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  create(
    @Body(ZodBody(createModelFamilySchema))
    body: ReturnType<typeof createModelFamilySchema.parse>,
  ) {
    return this.creative.createFamily(body);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateModelFamilySchema))
    body: ReturnType<typeof updateModelFamilySchema.parse>,
  ) {
    return this.creative.updateFamily(id, body);
  }

  @Delete(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.removeFamily(id);
  }
}

@Controller('platform/model-resolutions')
@SkipTenant()
export class PlatformModelResolutionsController {
  constructor(private readonly creative: PlatformCreativeService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  list(@Query() query: Record<string, string>) {
    return this.creative.listResolutions(
      listModelResolutionsSchema.parse(query),
    );
  }

  @Get('all')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  listAll() {
    return this.creative.listAllResolutions();
  }

  @Post()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  create(
    @Body(ZodBody(createModelResolutionSchema))
    body: ReturnType<typeof createModelResolutionSchema.parse>,
  ) {
    return this.creative.createResolution(body);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateModelResolutionSchema))
    body: ReturnType<typeof updateModelResolutionSchema.parse>,
  ) {
    return this.creative.updateResolution(id, body);
  }

  @Delete(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.removeResolution(id);
  }
}

@Controller('platform/model-aspect-ratios')
@SkipTenant()
export class PlatformModelAspectRatiosController {
  constructor(private readonly creative: PlatformCreativeService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  list(@Query() query: Record<string, string>) {
    return this.creative.listAspectRatios(
      listModelAspectRatiosSchema.parse(query),
    );
  }

  @Get('all')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  listAll() {
    return this.creative.listAllAspectRatios();
  }

  @Post()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  create(
    @Body(ZodBody(createModelAspectRatioSchema))
    body: ReturnType<typeof createModelAspectRatioSchema.parse>,
  ) {
    return this.creative.createAspectRatio(body);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateModelAspectRatioSchema))
    body: ReturnType<typeof updateModelAspectRatioSchema.parse>,
  ) {
    return this.creative.updateAspectRatio(id, body);
  }

  @Delete(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.removeAspectRatio(id);
  }
}

@Controller('platform/model-providers')
@SkipTenant()
export class PlatformModelProvidersController {
  constructor(private readonly creative: PlatformCreativeService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  list(@Query() query: Record<string, string>) {
    return this.creative.listProviders(listModelProvidersSchema.parse(query));
  }

  @Get('all')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_READ)
  listAll() {
    return this.creative.listAllProviders();
  }

  @Post()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  create(
    @Body(ZodBody(createModelProviderSchema))
    body: ReturnType<typeof createModelProviderSchema.parse>,
  ) {
    return this.creative.createProvider(body);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateModelProviderSchema))
    body: ReturnType<typeof updateModelProviderSchema.parse>,
  ) {
    return this.creative.updateProvider(id, body);
  }

  @Delete(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_SETTINGS_WRITE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.removeProvider(id);
  }
}

@Controller('platform/model-registry')
@SkipTenant()
export class PlatformModelRegistryController {
  constructor(private readonly creative: PlatformCreativeService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ)
  list(@Query() query: Record<string, string>) {
    return this.creative.listRegistryEntries(
      listModelRegistryEntriesSchema.parse(query),
    );
  }

  @Get('all')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ)
  listAll() {
    return this.creative.listAllRegistryEntries();
  }

  @Post()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_WRITE)
  create(
    @Body(ZodBody(createModelRegistryEntrySchema))
    body: ReturnType<typeof createModelRegistryEntrySchema.parse>,
  ) {
    return this.creative.createRegistryEntry(body);
  }

  @Patch(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateModelRegistryEntrySchema))
    body: ReturnType<typeof updateModelRegistryEntrySchema.parse>,
  ) {
    return this.creative.updateRegistryEntry(id, body);
  }

  @Delete(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_WRITE)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.removeRegistryEntry(id);
  }
}

@Controller('platform/creative/generation-jobs')
@SkipTenant()
export class PlatformGenerationJobsController {
  constructor(private readonly creative: PlatformCreativeService) {}

  @Get()
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ)
  list(@Query() query: Record<string, string>) {
    return this.creative.listGenerationJobs(
      listPlatformGenerationJobsSchema.parse(query),
    );
  }

  @Get('stats')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ)
  stats(@Query() query: Record<string, string>) {
    return this.creative.getGenerationJobStats(
      platformGenerationJobStatsSchema.parse(query),
    );
  }

  @Get(':id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_READ)
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.getGenerationJob(id);
  }

  @Post(':id/refund')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_MODEL_REGISTRY_WRITE)
  refund(@Param('id', ParseUUIDPipe) id: string) {
    return this.creative.refundGenerationJob(id);
  }
}
