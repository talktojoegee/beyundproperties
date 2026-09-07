import {
  DynamicModule,
  MiddlewareConsumer,
  Module,
  NestModule,
  Type,
} from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { NotificationsModule } from '@saas/notifications';
import { PermissionsModule } from '@saas/permissions';
import { AddonCatalogService } from './application/addon-catalog.service';
import { AddonEntitlementService } from './application/addon-entitlement.service';
import { AddonLifecycleService } from './application/addon-lifecycle.service';
import { AddonPeriodHistoryService } from './application/addon-period-history.service';
import { AddonRegistryService } from './application/addon-registry.service';
import { AddonEntitlementGuard } from './guards/addon-entitlement.guard';
import { AddonContextInterceptor } from './interceptors/addon-context.interceptor';
import { AddonContextMiddleware } from './middleware/addon-context.middleware';
import { MarketplaceController } from './presentation/marketplace.controller';
import { PlatformAddonCatalogController } from './presentation/platform-addon-catalog.controller';

export interface MarketplaceModuleOptions {
  addonModules?: Type<unknown>[];
}

@Module({})
export class MarketplaceModule implements NestModule {
  static forRoot(options: MarketplaceModuleOptions = {}): DynamicModule {
    return {
      module: MarketplaceModule,
      global: true,
      imports: [
        PermissionsModule,
        NotificationsModule,
        ...(options.addonModules ?? []),
      ],
      controllers: [MarketplaceController, PlatformAddonCatalogController],
      providers: [
        AddonRegistryService,
        AddonCatalogService,
        AddonEntitlementService,
        AddonLifecycleService,
        AddonPeriodHistoryService,
        AddonContextMiddleware,
        AddonContextInterceptor,
        AddonEntitlementGuard,
        {
          provide: APP_INTERCEPTOR,
          useClass: AddonContextInterceptor,
        },
      ],
      exports: [
        AddonRegistryService,
        AddonEntitlementService,
        AddonLifecycleService,
        AddonPeriodHistoryService,
        AddonCatalogService,
        AddonEntitlementGuard,
      ],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(AddonContextMiddleware).forRoutes('*');
  }
}
