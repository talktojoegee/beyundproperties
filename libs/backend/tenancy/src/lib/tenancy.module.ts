import {
  MiddlewareConsumer,
  Module,
  NestModule,
  forwardRef,
} from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { NotificationsModule } from '@saas/notifications';
import { TenantGuard } from './guards/tenant.guard';
import { TenantMiddleware } from './middleware/tenant.middleware';
import { PlatformAuthController } from './presentation/platform-auth.controller';
import {
  PlatformGenerationJobsController,
  PlatformModelAspectRatiosController,
  PlatformModelFamiliesController,
  PlatformModelFeaturesController,
  PlatformModelProvidersController,
  PlatformModelRegistryController,
  PlatformModelResolutionsController,
} from './presentation/platform-creative.controller';
import { PlatformController } from './presentation/platform.controller';
import { PlatformTenantsController } from './presentation/platform-tenants.controller';
import { PlatformEnvConfigController } from './presentation/platform-env-config.controller';
import { PlatformSettingsController } from './presentation/platform-settings.controller';
import { PlatformContactController } from './presentation/platform-contact.controller';
import { PlatformBillingController } from './presentation/platform-billing.controller';
import { PlatformUsersController } from './presentation/platform-users.controller';
import { PlatformOpsController } from './presentation/platform-ops.controller';
import { PlatformAdminsController } from './presentation/platform-admins.controller';
import { PlatformReportsController } from './presentation/platform-reports.controller';
import { PlatformSupportController } from './presentation/platform-support.controller';
import { TenantController } from './presentation/tenant.controller';
import { TenantSupportController } from './presentation/tenant-support.controller';
import { PlatformCreativeService } from './services/platform-creative.service';
import { PlatformAuthService } from './services/platform-auth.service';
import { PlatformTenantsService } from './services/platform-tenants.service';
import { PlatformSettingsService } from './services/platform-settings.service';
import { PlatformContactService } from './services/platform-contact.service';
import { PlatformEnvConfigService } from './services/platform-env-config.service';
import { PlatformBillingService } from './services/platform-billing.service';
import { PlatformUsersService } from './services/platform-users.service';
import { PlatformOpsService } from './services/platform-ops.service';
import { PlatformAdminsService } from './services/platform-admins.service';
import { PlatformAdminActivityService } from './services/platform-admin-activity.service';
import { PlatformReportsService } from './services/platform-reports.service';
import { SupportTicketService } from './services/support-ticket.service';
import { TenantService } from './services/tenant.service';
import { TenantAssetService } from './services/tenant-asset.service';
import { PlatformAssetService } from './services/platform-asset.service';

@Module({
  imports: [
    forwardRef(() => AuthModule),
    forwardRef(() => NotificationsModule),
  ],
  controllers: [
    TenantController,
    TenantSupportController,
    PlatformController,
    PlatformTenantsController,
    PlatformSettingsController,
    PlatformContactController,
    PlatformEnvConfigController,
    PlatformBillingController,
    PlatformUsersController,
    PlatformOpsController,
    PlatformAdminsController,
    PlatformReportsController,
    PlatformSupportController,
    PlatformAuthController,
    PlatformModelFeaturesController,
    PlatformModelFamiliesController,
    PlatformModelResolutionsController,
    PlatformModelAspectRatiosController,
    PlatformModelProvidersController,
    PlatformModelRegistryController,
    PlatformGenerationJobsController,
  ],
  providers: [
    TenantService,
    TenantAssetService,
    PlatformAssetService,
    PlatformCreativeService,
    PlatformAuthService,
    PlatformTenantsService,
    PlatformSettingsService,
    PlatformContactService,
    PlatformEnvConfigService,
    PlatformBillingService,
    PlatformUsersService,
    PlatformOpsService,
    PlatformAdminsService,
    PlatformAdminActivityService,
    PlatformReportsService,
    SupportTicketService,
    TenantMiddleware,
    TenantGuard,
  ],
  exports: [TenantService, TenantGuard, PlatformEnvConfigService],
})
export class TenancyModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantMiddleware).forRoutes('*');
  }
}
