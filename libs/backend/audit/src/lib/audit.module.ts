import { Module } from '@nestjs/common';
import { TenantAuditTrailController } from './tenant-audit-trail.controller';
import { TenantAuditTrailService } from './tenant-audit-trail.service';

@Module({
  controllers: [TenantAuditTrailController],
  providers: [TenantAuditTrailService],
  exports: [TenantAuditTrailService],
})
export class AuditModule {}
