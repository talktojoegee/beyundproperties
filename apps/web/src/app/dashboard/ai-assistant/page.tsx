'use client';

import { useAiBriefing, useAiConversation, useAiConversations, useAiUsage } from '@saas/hooks';
import { Button, Card, CardBody, CardHeader, cn } from '@saas/ui';
import { PageHeader } from '@saas/navigation';
import { Loader2, MessageSquare, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AI_ASSISTANT_TAGLINE, openAiAssistant } from '../../../components/ai-assistant/ai-assistant-copy';
import {
  conversationPreview,
  formatChatTime,
  groupConversationsByRecency,
} from '../../../components/ai-assistant/ai-assistant-history';
import { AiAssistantMessageThread } from '../../../components/ai-assistant/ai-assistant-message-thread';

export default function AiAssistantPage() {
  const { data: briefing } = useAiBriefing();
  const { data: usage } = useAiUsage();
  const { data: conversations, isLoading: historyLoading } = useAiConversations();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: selected, isFetching: threadLoading } = useAiConversation(
    selectedId,
    Boolean(selectedId),
  );

  const groups = useMemo(
    () => groupConversationsByRecency(conversations ?? []),
    [conversations],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant"
        description={AI_ASSISTANT_TAGLINE}
        action={
          <div className="flex gap-2">
            <Button onClick={() => openAiAssistant()}>
              <Sparkles className="h-4 w-4" />
              New chat
            </Button>
            <Link
              href="/dashboard/ai-assistant/knowledge"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Knowledge
            </Link>
            <Link
              href="/dashboard/ai-assistant/settings"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Settings
            </Link>
            <Link
              href="/dashboard/ai-assistant/audit"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              Audit log
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Daily briefing" />
          <CardBody className="space-y-3 text-sm">
            <p className="font-medium text-slate-800 dark:text-slate-100">
              {briefing?.greeting ?? 'Loading briefing…'}
            </p>
            <ul className="space-y-1 text-slate-600 dark:text-slate-300">
              {(briefing?.summary ?? []).map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Usage this month" />
          <CardBody className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="text-slate-500">Requests</p>
              <p className="text-lg font-semibold">
                {usage?.requestCount ?? 0} / {usage?.monthlyRequestLimit ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Tokens</p>
              <p className="text-lg font-semibold">
                {usage?.totalTokens ?? 0} / {usage?.monthlyTokenLimit ?? '—'}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Conversation history"
          description="Reopen any past question and the assistant’s reply."
        />
        <CardBody>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
            <div className="max-h-[34rem] space-y-4 overflow-y-auto pr-1">
              {historyLoading ? (
                <p className="text-sm text-slate-500">Loading conversations…</p>
              ) : null}
              {!historyLoading && groups.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-800">
                  No chats yet. Start a conversation and it will be saved here with every reply.
                </div>
              ) : null}
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {group.label}
                  </p>
                  <div className="space-y-1.5">
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={cn(
                          'w-full rounded-2xl border px-3 py-3 text-left transition',
                          selectedId === item.id
                            ? 'border-brand-200 bg-brand-50 dark:border-brand-900 dark:bg-brand-950/30'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700',
                        )}
                      >
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                          {item.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {conversationPreview(item)}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-400">
                          {item.messageCount} message{item.messageCount === 1 ? '' : 's'}
                          {item.updatedAt ? ` · ${formatChatTime(item.updatedAt)}` : ''}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="min-h-[22rem] rounded-3xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-950/40">
              {!selectedId ? (
                <div className="flex h-full min-h-[18rem] flex-col items-center justify-center text-center text-sm text-slate-500">
                  <MessageSquare className="mb-3 h-8 w-8 text-slate-300" />
                  <p>Select a conversation to read the full exchange.</p>
                </div>
              ) : threadLoading && !selected ? (
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading messages…
                </div>
              ) : selected ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                        {selected.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {selected.messageCount} messages · last updated{' '}
                        {formatChatTime(selected.updatedAt)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openAiAssistant(selected.id)}
                    >
                      Continue in chat
                    </Button>
                  </div>
                  <AiAssistantMessageThread
                    messages={selected.messages}
                    pendingConfirmations={selected.pendingConfirmations}
                    onEditPrompt={(content) =>
                      openAiAssistant(selected.id, { draft: content })
                    }
                  />
                </div>
              ) : null}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
