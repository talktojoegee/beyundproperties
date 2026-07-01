import {
  DynamicModule,
  MiddlewareConsumer,
  Module,
  NestModule,
  Type,
} from '@nestjs/common';
import { PermissionsModule } from '@saas/permissions';
import { AddonCatalogService } from './application/addon-catalog.service';
import { AddonEntitlementService } from './application/addon-entitlement.service';
import { AddonLifecycleService } from './application/addon-lifecycle.service';
import { AddonRegistryService } from './application/addon-registry.service';
import { AddonEntitlementGuard } from './guards/addon-entitlement.guard';
import { AddonContextMiddleware } from './middleware/addon-context.middleware';
import { MarketplaceController } from './presentation/marketplace.controller';

export interface MarketplaceModuleOptions {
  addonModules?: Type<unknown>[];
}

@Module({})
export class MarketplaceModule implements NestModule {
  static forRoot(options: MarketplaceModuleOptions = {}): DynamicModule {
    return {
      module: MarketplaceModule,
      global: true,
      imports: [PermissionsModule, ...(options.addonModules ?? [])],
      controllers: [MarketplaceController],
      providers: [
        AddonRegistryService,
        AddonCatalogService,
        AddonEntitlementService,
        AddonLifecycleService,
        AddonContextMiddleware,
        AddonEntitlementGuard,
      ],
      exports: [
        AddonRegistryService,
        AddonEntitlementService,
        AddonLifecycleService,
        AddonCatalogService,
        AddonEntitlementGuard,
      ],
    };
  }

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(AddonContextMiddleware).forRoutes('*');
  }
}
