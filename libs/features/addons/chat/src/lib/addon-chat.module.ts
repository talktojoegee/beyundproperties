import { Module } from '@nestjs/common';
import { AuthModule } from '@saas/auth';
import { NotificationsModule } from '@saas/notifications';
import { TenancyModule } from '@saas/tenancy';
import { ChatRealtimeHub } from './application/chat-realtime.hub';
import { ChatService } from './application/chat.service';
import { ChatAddon, chatAddonProvider } from './chat.addon';
import { ChatController } from './presentation/chat.controller';

@Module({
  imports: [AuthModule, TenancyModule, NotificationsModule],
  controllers: [ChatController],
  providers: [ChatAddon, chatAddonProvider, ChatService, ChatRealtimeHub],
  exports: [chatAddonProvider, ChatService, ChatRealtimeHub],
})
export class AddonChatModule {}
