import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { TenancyModule } from '@saas/tenancy';
import { LeaveDefaultsService } from './application/leave-defaults.service';
import { LeaveService } from './application/leave.service';
import { LeaveAddon, leaveAddonProvider } from './leave.addon';
import { LeaveController } from './presentation/leave.controller';

@Module({
  imports: [AuthModule, TenancyModule],
  controllers: [LeaveController],
  providers: [
    LeaveAddon,
    leaveAddonProvider,
    LeaveDefaultsService,
    LeaveService,
  ],
  exports: [leaveAddonProvider, LeaveService],
})
export class AddonLeaveModule {}
