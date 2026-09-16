import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'events';
import type { ChatMessageDto, ChatRoomDto } from '@saas/types';

export type ChatRealtimeEvent =
  | {
      type: 'message.created';
      tenantId: string;
      roomId: string;
      message: ChatMessageDto;
    }
  | { type: 'room.updated'; tenantId: string; room: ChatRoomDto };

@Injectable()
export class ChatRealtimeHub {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(200);
  }

  publish(event: ChatRealtimeEvent) {
    this.emitter.emit(`tenant:${event.tenantId}`, event);
    if (event.type === 'message.created') {
      this.emitter.emit(`room:${event.roomId}`, event);
    }
  }

  subscribeTenant(
    tenantId: string,
    listener: (event: ChatRealtimeEvent) => void,
  ): () => void {
    const key = `tenant:${tenantId}`;
    this.emitter.on(key, listener);
    return () => this.emitter.off(key, listener);
  }
}
