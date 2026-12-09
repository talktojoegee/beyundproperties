import {
  Body,
  Controller,
  Get,
  MessageEvent,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Sse,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  addChatRoomMembersSchema,
  createChatRoomSchema,
  listChatMessagesSchema,
  sendChatMessageSchema,
  updateChatRoomSchema,
} from '@saas/validation';
import { Observable } from 'rxjs';
import { ChatRealtimeHub } from '../application/chat-realtime.hub';
import { ChatService } from '../application/chat.service';
import { CHAT_PERMISSIONS } from '../chat.addon';

@Controller('chat')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CHAT)
export class ChatController {
  constructor(
    private readonly chat: ChatService,
    private readonly realtime: ChatRealtimeHub,
  ) {}

  @Get('directory')
  @RequirePermissions(CHAT_PERMISSIONS.READ)
  listDirectory(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.chat.listDirectory(tenant.tenantId!, user.membershipId!);
  }

  @Get('unread')
  @RequirePermissions(CHAT_PERMISSIONS.READ)
  unreadSummary(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.chat.unreadSummary(tenant.tenantId!, user.membershipId!);
  }

  @Sse('events')
  @RequirePermissions(CHAT_PERMISSIONS.READ)
  streamEvents(
    @CurrentTenant() tenant: TenantContextData,
  ): Observable<MessageEvent> {
    const tenantId = tenant.tenantId!;
    return new Observable<MessageEvent>((subscriber) => {
      const unsubscribe = this.realtime.subscribeTenant(tenantId, (event) => {
        subscriber.next({ data: event });
      });
      subscriber.next({ data: { type: 'connected', tenantId } });
      const heartbeat = setInterval(() => {
        subscriber.next({ type: 'ping', data: { type: 'ping' } });
      }, 25_000);
      return () => {
        clearInterval(heartbeat);
        unsubscribe();
      };
    });
  }

  @Get('rooms')
  @RequirePermissions(CHAT_PERMISSIONS.READ)
  listRooms(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.chat.listRooms(tenant.tenantId!, user.membershipId!);
  }

  @Post('rooms')
  @RequirePermissions(CHAT_PERMISSIONS.MANAGE)
  createRoom(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createChatRoomSchema))
    body: ReturnType<typeof createChatRoomSchema.parse>,
  ) {
    return this.chat.createRoom(tenant.tenantId!, user.membershipId!, body);
  }

  @Patch('rooms/:roomId')
  @RequirePermissions(CHAT_PERMISSIONS.MANAGE)
  updateRoom(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body(ZodBody(updateChatRoomSchema))
    body: ReturnType<typeof updateChatRoomSchema.parse>,
  ) {
    return this.chat.updateRoom(
      tenant.tenantId!,
      user.membershipId!,
      roomId,
      body,
    );
  }

  @Get('rooms/:roomId/messages')
  @RequirePermissions(CHAT_PERMISSIONS.READ)
  listMessages(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listChatMessagesSchema.parse(query);
    return this.chat.listMessages(
      tenant.tenantId!,
      user.membershipId!,
      roomId,
      parsed,
    );
  }

  @Post('rooms/:roomId/messages')
  @RequirePermissions(CHAT_PERMISSIONS.WRITE)
  sendMessage(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body(ZodBody(sendChatMessageSchema))
    body: ReturnType<typeof sendChatMessageSchema.parse>,
  ) {
    return this.chat.sendMessage(
      tenant.tenantId!,
      user.membershipId!,
      roomId,
      body,
    );
  }

  @Post('rooms/:roomId/read')
  @RequirePermissions(CHAT_PERMISSIONS.READ)
  markRead(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('roomId', ParseUUIDPipe) roomId: string,
  ) {
    return this.chat.markRead(tenant.tenantId!, user.membershipId!, roomId);
  }

  @Post('rooms/:roomId/members')
  @RequirePermissions(CHAT_PERMISSIONS.MANAGE)
  addMembers(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body(ZodBody(addChatRoomMembersSchema))
    body: ReturnType<typeof addChatRoomMembersSchema.parse>,
  ) {
    return this.chat.addMembers(
      tenant.tenantId!,
      user.membershipId!,
      roomId,
      body,
    );
  }
}
