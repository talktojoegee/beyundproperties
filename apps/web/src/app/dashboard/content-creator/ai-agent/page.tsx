'use client';

import { AiAssistantMessageThread } from '../../../../components/ai-assistant/ai-assistant-message-thread';
import { ContentCreatorAddonGate } from '../../../../components/content-creator/content-creator-addon-gate';
import {
  useConfirmCreatorAgentAction,
  useCreatorAgentChat,
  useCreatorAgentConversation,
  useCreatorAgentConversations,
  useCreatorAgentPrompts,
} from '@saas/hooks';
import type { AiMessageDto, AiPendingConfirmationDto } from '@saas/types';
import { Button, Card, CardBody, cn } from '@saas/ui';
import { Loader2, MessageSquarePlus, Send, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function ContentCreatorAgentPage() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [localMessages, setLocalMessages] = useState<AiMessageDto[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: prompts } = useCreatorAgentPrompts();
  const { data: conversations } = useCreatorAgentConversations();
  const { data: conversation, isFetching: threadLoading } =
    useCreatorAgentConversation(
      conversationId ?? undefined,
      Boolean(conversationId),
    );
  const chat = useCreatorAgentChat();
  const confirmAction = useConfirmCreatorAgentAction();

  const pendingConfirmations = useMemo(
    () => conversation?.pendingConfirmations ?? [],
    [conversation?.pendingConfirmations],
  );

  useEffect(() => {
    if (!conversation?.messages) return;
    setLocalMessages(conversation.messages);
  }, [conversation?.messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [localMessages, chat.isPending]);

  const sendMessage = async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed || chat.isPending) return;

    const optimisticUser: AiMessageDto = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setLocalMessages((current) => [...current, optimisticUser]);
    setDraft('');

    const result = await chat.mutateAsync({
      conversationId: conversationId ?? undefined,
      message: trimmed,
    });

    setConversationId(result.conversationId);
    if (result.message) {
      setLocalMessages((current) => [...current, result.message]);
    }
  };

  const handleConfirm = async (
    confirmation: AiPendingConfirmationDto,
    confirmed: boolean,
  ) => {
    await confirmAction.mutateAsync({
      confirmationId: confirmation.id,
      confirmed,
    });
    if (conversationId) {
      const refreshed = await chat.mutateAsync({
        conversationId,
        message: confirmed
          ? 'The confirmed action completed. Summarize the result.'
          : 'I cancelled the pending action.',
      });
      if (refreshed.message) {
        setLocalMessages((current) => [...current, refreshed.message]);
      }
    }
  };

  return (
    <ContentCreatorAddonGate
      title="AI Creator Agent"
      description="Plan content, generate platform-native posts, and schedule or publish with tool-based assistance."
    >
      <div className="grid gap-6 xl:grid-cols-[280px_1fr]">
        <Card className="h-fit xl:sticky xl:top-4">
          <CardBody className="space-y-4">
            <Button
              className="w-full"
              variant="outline"
              onClick={() => {
                setConversationId(null);
                setLocalMessages([]);
                setDraft('');
              }}
            >
              <MessageSquarePlus className="mr-2 h-4 w-4" />
              New conversation
            </Button>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Suggested prompts
              </p>
              <div className="space-y-2">
                {(prompts?.prompts ?? []).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/50 dark:border-slate-800 dark:text-slate-300"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Recent
              </p>
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {(conversations ?? []).length === 0 ? (
                  <p className="text-sm text-slate-400">No conversations yet</p>
                ) : (
                  conversations?.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setConversationId(item.id)}
                      className={cn(
                        'w-full rounded-lg px-3 py-2 text-left text-sm',
                        conversationId === item.id
                          ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/30 dark:text-brand-300'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900',
                      )}
                    >
                      <p className="truncate font-medium">{item.title}</p>
                      <p className="truncate text-xs text-slate-400">
                        {item.lastMessagePreview ?? 'Empty'}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="flex min-h-[560px] flex-col">
          <CardBody className="flex flex-1 flex-col p-0">
            <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-violet-500" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Creator Agent
                  </p>
                  <p className="text-xs text-slate-500">
                    Uses AI credits · Schedule/publish actions require
                    confirmation
                  </p>
                </div>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
              {localMessages.length === 0 && !threadLoading ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
                  <Sparkles className="mb-3 h-10 w-10 text-brand-400" />
                  <p className="max-w-md text-sm">
                    Ask me to generate content, review your calendar, create
                    drafts, or prepare a publish plan for your connected
                    accounts.
                  </p>
                </div>
              ) : (
                <AiAssistantMessageThread
                  messages={localMessages}
                  pending={chat.isPending || threadLoading}
                  pendingConfirmations={pendingConfirmations}
                  onConfirm={handleConfirm}
                  onEditPrompt={setDraft}
                />
              )}
            </div>

            <div className="border-t border-slate-200 p-4 dark:border-slate-800">
              <div className="flex gap-2">
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={3}
                  placeholder="Ask the Creator Agent…"
                  className="flex-1 resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-950"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      void sendMessage(draft);
                    }
                  }}
                />
                <Button
                  className="self-end"
                  disabled={chat.isPending || !draft.trim()}
                  onClick={() => sendMessage(draft)}
                >
                  {chat.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </ContentCreatorAddonGate>
  );
}
