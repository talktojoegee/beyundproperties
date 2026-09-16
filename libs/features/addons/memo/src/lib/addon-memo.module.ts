import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { NotificationsModule } from '@saas/notifications';
import { TenancyModule } from '@saas/tenancy';
import { MemoService } from './application/memo.service';
import { MemoAddon, memoAddonProvider } from './memo.addon';
import { MemoController } from './presentation/memo.controller';

@Module({
  imports: [AuthModule, TenancyModule, NotificationsModule],
  controllers: [MemoController],
  providers: [MemoAddon, memoAddonProvider, MemoService],
  exports: [memoAddonProvider],
})
export class AddonMemoModule {}

/** @deprecated Prefer AddonMemoModule — Messaging was rebranded to Memo. */
export { AddonMemoModule as AddonMessagingModule };
