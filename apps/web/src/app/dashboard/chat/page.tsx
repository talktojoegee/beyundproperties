'use client';

import { ChatAddonGate } from '../../../components/chat/chat-addon-gate';
import { ChatApp } from '../../../components/chat/chat-app';

export default function ChatPage() {
  return (
    <ChatAddonGate
      title="Chat"
      description="Real-time team messaging with groups, emoji, file sharing, and unread notifications"
    >
      <ChatApp />
    </ChatAddonGate>
  );
}
