'use client';

import { ADDON_SLUGS } from '@saas/constants';
import { useAddonAccess } from '@saas/hooks';
import { MessageSquareText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AI_ASSISTANT_OPEN_EVENT } from './ai-assistant-copy';
import { AiAssistantPanel } from './ai-assistant-panel';

export function AiAssistantButton() {
  const { hasAccess, isLoading } = useAddonAccess(ADDON_SLUGS.AI_ASSISTANT);
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    function onOpen(event: Event) {
      const detail = (
        event as CustomEvent<{
          conversationId?: string | null;
          draft?: string | null;
        }>
      ).detail;
      setConversationId(detail?.conversationId ?? null);
      setDraft(detail?.draft ?? null);
      setOpen(true);
    }
    window.addEventListener(AI_ASSISTANT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(AI_ASSISTANT_OPEN_EVENT, onOpen);
  }, []);

  if (isLoading || !hasAccess) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        aria-label="Open AI assistant"
        onClick={() => {
          setConversationId(null);
          setDraft(null);
          setOpen(true);
        }}
        className="fixed bottom-6 right-6 z-[60] inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-xl shadow-brand-600/30 transition hover:scale-105 hover:shadow-brand-600/40"
      >
        <MessageSquareText className="h-6 w-6" />
      </button>
      <AiAssistantPanel
        open={open}
        initialConversationId={conversationId}
        initialDraft={draft}
        onClose={() => {
          setOpen(false);
          setConversationId(null);
          setDraft(null);
        }}
      />
    </>
  );
}
