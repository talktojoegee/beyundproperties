import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TenantGuard } from './guards/tenant.guard';
import { TenantMiddleware } from './middleware/tenant.middleware';
import { PlatformController } from './presentation/platform.controller';
import { TenantController } from './presentation/tenant.controller';
import { TenantService } from './services/tenant.service';
import { TenantAssetService } from './services/tenant-asset.service';

@Module({
  controllers: [TenantController, PlatformController],
  providers: [TenantService, TenantAssetService, TenantMiddleware, TenantGuard],
  exports: [TenantService, TenantGuard],
})
export class TenancyModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TenantMiddleware).forRoutes('*');
  }
}
