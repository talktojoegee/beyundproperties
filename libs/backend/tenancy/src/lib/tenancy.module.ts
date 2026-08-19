import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { NotificationsModule } from '@saas/notifications';
import { TenantGuard } from './guards/tenant.guard';
import { TenantMiddleware } from './middleware/tenant.middleware';
import { PlatformAuthController } from './presentation/platform-auth.controller';
import {
  PlatformModelAspectRatiosController,
  PlatformModelFamiliesController,
  PlatformModelFeaturesController,
  PlatformModelProvidersController,
  PlatformModelRegistryController,
  PlatformModelResolutionsController,
} from './presentation/platform-creative.controller';
import { PlatformController } from './presentation/platform.controller';
import { PlatformTenantsController } from './presentation/platform-tenants.controller';
import { PlatformSettingsController } from './presentation/platform-settings.controller';
import { PlatformBillingController } from './presentation/platform-billing.controller';
import { PlatformUsersController } from './presentation/platform-users.controller';
import { PlatformOpsController } from './presentation/platform-ops.controller';
import { PlatformAdminsController } from './presentation/platform-admins.controller';
import { PlatformReportsController } from './presentation/platform-reports.controller';
import { TenantController } from './presentation/tenant.controller';
import { PlatformCreativeService } from './services/platform-creative.service';
import { PlatformAuthService } from './services/platform-auth.service';
import { PlatformTenantsService } from './services/platform-tenants.service';
import { PlatformSettingsService } from './services/platform-settings.service';
import { PlatformBillingService } from './services/platform-billing.service';
import { PlatformUsersService } from './services/platform-users.service';
import { PlatformOpsService } from './services/platform-ops.service';
import { PlatformAdminsService } from './services/platform-admins.service';
import { PlatformAdminActivityService } from './services/platform-admin-activity.service';
import { PlatformReportsService } from './services/platform-reports.service';
import { TenantService } from './services/tenant.service';
import { TenantAssetService } from './services/tenant-asset.service';

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [
    TenantController,
    PlatformController,
    PlatformTenantsController,
    PlatformSettingsController,
    PlatformBillingController,
    PlatformUsersController,
    PlatformOpsController,
    PlatformAdminsController,
    PlatformReportsController,
    PlatformAuthController,
    PlatformModelFeaturesController,
    PlatformModelFamiliesController,
    PlatformModelResolutionsController,
    PlatformModelAspectRatiosController,
    PlatformModelProvidersController,
    PlatformModelRegistryController,
  ],
  providers: [
    TenantService,
    TenantAssetService,
    PlatformCreativeService,
    PlatformAuthService,
    PlatformTenantsService,
    PlatformSettingsService,
    PlatformBillingService,
    PlatformUsersService,
    PlatformOpsService,
    PlatformAdminsService,
    PlatformAdminActivityService,
    PlatformReportsService,
    TenantMiddleware,
    TenantGuard,
  ],
  exports: [TenantService, TenantGuard],
})
export class TenancyModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantMiddleware).forRoutes('*');
  }
}
