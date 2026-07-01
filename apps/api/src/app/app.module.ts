import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AddonAccountingModule } from '@saas/addon-accounting';
import { AddonCrmModule } from '@saas/addon-crm';
import { AddonHrModule } from '@saas/addon-hr';
import { AddonLeaveModule } from '@saas/addon-leave';
import { AuthModule, JwtAuthGuard } from '@saas/auth';
import { BillingModule } from '@saas/billing';
import { DatabaseModule } from '@saas/database';
import { FeatureLeasesModule } from '@saas/feature-leases';
import { FeaturePropertiesModule } from '@saas/feature-properties';
import { AddonEntitlementGuard, MarketplaceModule } from '@saas/marketplace';
import { PermissionGuard, PermissionsModule } from '@saas/permissions';
import { TenantGuard, TenancyModule } from '@saas/tenancy';
import { validateEnv } from '@saas/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      envFilePath: [
        join(process.cwd(), '.env'),
        join(__dirname, '../../../../.env'),
      ],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),
    DatabaseModule,
    AuthModule,
    TenancyModule,
    PermissionsModule,
    MarketplaceModule.forRoot({
      addonModules: [
        AddonCrmModule,
        AddonAccountingModule,
        AddonHrModule,
        AddonLeaveModule,
      ],
    }),
    BillingModule,
    FeaturePropertiesModule,
    FeatureLeasesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_GUARD, useClass: AddonEntitlementGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
