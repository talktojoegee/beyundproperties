import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join, resolve, dirname } from 'path';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AddonAccountingModule } from '@saas/addon-accounting';
import { AddonCrmModule } from '@saas/addon-crm';
import { AddonHrModule } from '@saas/addon-hr';
import { AddonLeaveModule } from '@saas/addon-leave';
import { AddonMediaModule } from '@saas/addon-media';
import { AddonPayrollModule } from '@saas/addon-payroll';
import { AddonProjectsModule } from '@saas/addon-projects';
import { AddonPropertiesModule } from '@saas/addon-properties';
import { AddonCalendarModule } from '@saas/addon-calendar';
import { AddonChatModule } from '@saas/addon-chat';
import { AddonMemoModule } from '@saas/addon-memo';
import { AddonTimesheetModule } from '@saas/addon-timesheet';
import { AddonAgentsModule } from '@saas/addon-agents';
import { AddonBulkSmsModule } from '@saas/addon-bulk-sms';
import { AddonLogisticsModule } from '@saas/addon-logistics';
import { AddonWorkflowModule } from '@saas/addon-workflow';
import { AddonAiAssistantModule } from '@saas/addon-ai-assistant';
import { AddonContentCreatorModule } from '@saas/addon-content-creator';
import { AddonReportsModule } from '@saas/addon-reports';
import { AuthModule, JwtAuthGuard } from '@saas/auth';
import { AnalyticsModule } from '@saas/analytics';
import { BillingModule } from '@saas/billing';
import { AuditModule } from '@saas/audit';
import { DatabaseModule } from '@saas/database';
import { FeatureLeasesModule } from '@saas/feature-leases';
import { AddonEntitlementGuard, MarketplaceModule } from '@saas/marketplace';
import { NotificationsModule } from '@saas/notifications';
import { InAppNotificationsHttpModule } from '@saas/notifications/http';
import { PermissionGuard, PermissionsModule } from '@saas/permissions';
import { AdminPermissionGuard } from '@saas/permissions';
import {
  TenantGuard,
  TenancyModule,
  RequestMetricsInterceptor,
} from '@saas/tenancy';
import { validateEnv } from '@saas/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SentryContextInterceptor } from './sentry-context.interceptor';

function resolveEnvPath(relativeFromApiDist: string): string {
  if (require.main?.filename) {
    return resolve(dirname(require.main.filename), relativeFromApiDist);
  }
  return resolve(__dirname, relativeFromApiDist);
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      envFilePath: [
        resolveEnvPath('../../../.env'),
        join(process.cwd(), '.env'),
      ],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),
    DatabaseModule,
    ScheduleModule.forRoot(),
    AnalyticsModule,
    AuthModule,
    TenancyModule,
    PermissionsModule,
    MarketplaceModule.forRoot({
      addonModules: [
        AddonCrmModule,
        AddonAccountingModule,
        AddonHrModule,
        AddonLeaveModule,
        AddonMediaModule,
        AddonPayrollModule,
        AddonProjectsModule,
        AddonPropertiesModule,
        AddonCalendarModule,
        AddonChatModule,
        AddonMemoModule,
        AddonTimesheetModule,
        AddonAgentsModule,
        AddonBulkSmsModule,
        AddonLogisticsModule,
        AddonWorkflowModule,
        AddonAiAssistantModule,
        AddonContentCreatorModule,
        AddonReportsModule,
      ],
    }),
    BillingModule,
    AuditModule,
    NotificationsModule,
    InAppNotificationsHttpModule,
    FeatureLeasesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_INTERCEPTOR, useClass: SentryContextInterceptor },
    { provide: APP_INTERCEPTOR, useClass: RequestMetricsInterceptor },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_GUARD, useClass: AdminPermissionGuard },
    { provide: APP_GUARD, useClass: AddonEntitlementGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
