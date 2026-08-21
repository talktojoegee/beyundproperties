'use client';

import {
  useAiBriefing,
  useAiChat,
  useAiConversation,
  useAiConversations,
  useAiCreditBalance,
  useAiCreditPacks,
  useConfirmAiAction,
  useDeleteAiConversation,
  useInitiateAiCreditPurchase,
  useVerifyAiCreditPurchase,
} from '@saas/hooks';
import type {
  AiConversationSummaryDto,
  AiMessageDto,
  AiPendingConfirmationDto,
} from '@saas/types';
import {
  Button,
  cn,
  notifyTransactionError,
  notifyTransactionSuccess,
} from '@saas/ui';
import {
  Check,
  Coins,
  History,
  Loader2,
  MessageSquarePlus,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  loadPaystackScript,
  openPaystackPopup,
} from '../../lib/paystack-inline';
import { AI_ASSISTANT_TAGLINE } from './ai-assistant-copy';
import {
  conversationPreview,
  formatChatTime,
  groupConversationsByRecency,
} from './ai-assistant-history';
import { AiAssistantMessageThread } from './ai-assistant-message-thread';

function inferModule(pathname: string) {
  const segment = pathname.split('/').filter(Boolean)[1] ?? '';
  return segment || null;
}

export function AiAssistantPanel({
  open,
  onClose,
  initialConversationId = null,
  initialDraft = null,
}: {
  open: boolean;
  onClose: () => void;
  initialConversationId?: string | null;
  initialDraft?: string | null;
}) {
  const pathname = usePathname();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [query, setQuery] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [localMessages, setLocalMessages] = useState<AiMessageDto[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  const { data: briefing } = useAiBriefing(open);
  const { data: conversations, isLoading: historyLoading } =
    useAiConversations(open);
  const { data: conversation, isFetching: threadLoading } = useAiConversation(
    conversationId,
    open && Boolean(conversationId),
  );
  const chat = useAiChat();
  const confirmAction = useConfirmAiAction();
  const removeConversation = useDeleteAiConversation();
  const { data: creditBalance } = useAiCreditBalance(open);
  const { data: creditPacks } = useAiCreditPacks(open);
  const initiatePurchase = useInitiateAiCreditPurchase();
  const verifyPurchase = useVerifyAiCreditPurchase();
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [purchasingPackId, setPurchasingPackId] = useState<string | null>(null);

  const suggestedPrompts = useMemo(() => {
    return (
      briefing?.suggestedPrompts ?? [
        'Give me my daily briefing',
        'Show my pending approvals',
        'Search for a contact',
      ]
    );
  }, [briefing]);

  const filteredHistory = useMemo(() => {
    const rows = conversations ?? [];
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return rows;
    }
    return rows.filter((item) => {
      const haystack =
        `${item.title} ${item.lastMessagePreview ?? ''}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [conversations, query]);

  const historyGroups = useMemo(
    () => groupConversationsByRecency(filteredHistory),
    [filteredHistory],
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    setConversationId(initialConversationId);
    if (!initialConversationId) {
      setLocalMessages([]);
    }
    if (initialDraft) {
      setDraft(initialDraft);
      window.setTimeout(() => {
        composerRef.current?.focus();
        composerRef.current?.setSelectionRange(
          initialDraft.length,
          initialDraft.length,
        );
      }, 50);
    }
  }, [open, initialConversationId, initialDraft]);

  useEffect(() => {
    if (!conversationId) {
      setLocalMessages([]);
      return;
    }
    if (conversation?.id === conversationId && conversation.messages) {
      setLocalMessages(conversation.messages);
    }
  }, [conversationId, conversation?.id, conversation?.messages]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [localMessages, chat.isPending]);

  function startNewChat() {
    setConversationId(null);
    setLocalMessages([]);
    setDraft('');
  }

  function handleEditPrompt(content: string) {
    setDraft(content);
    window.setTimeout(() => {
      composerRef.current?.focus();
      composerRef.current?.setSelectionRange(content.length, content.length);
    }, 0);
  }

  async function sendMessage(message: string) {
    const trimmed = message.trim();
    if (!trimmed || chat.isPending) return;

    setDraft('');
    setLocalMessages((current) => [
      ...current,
      {
        id: `local-${Date.now()}`,
        role: 'user',
        content: trimmed,
        model: null,
        provider: null,
        promptTokens: null,
        completionTokens: null,
        totalTokens: null,
        createdAt: new Date().toISOString(),
      },
    ]);

    try {
      const response = await chat.mutateAsync({
        conversationId: conversationId ?? undefined,
        message: trimmed,
        context: {
          module: inferModule(pathname ?? '') ?? undefined,
        },
      });
      setConversationId(response.conversationId);
      setLocalMessages((current) => [...current, response.message]);
    } catch (error) {
      notifyTransactionError(
        'AI request failed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  async function handleConfirm(
    confirmation: AiPendingConfirmationDto,
    confirmed: boolean,
  ) {
    try {
      await confirmAction.mutateAsync({
        confirmationId: confirmation.id,
        input: { confirmed },
      });
      notifyTransactionSuccess(
        confirmed ? 'Action confirmed' : 'Action cancelled',
      );
    } catch (error) {
      notifyTransactionError(
        'Could not resolve action',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  async function handleDelete(item: AiConversationSummaryDto) {
    try {
      await removeConversation.mutateAsync(item.id);
      if (conversationId === item.id) {
        startNewChat();
      }
      notifyTransactionSuccess('Conversation removed from history');
    } catch (error) {
      notifyTransactionError(
        'Could not remove conversation',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  if (!open) return null;

  const activeTitle =
    conversations?.find((item) => item.id === conversationId)?.title ??
    'New conversation';

  return (
    <div className="fixed inset-0 z-[70] flex justify-end">
      <button
        type="button"
        aria-label="Close AI assistant"
        className="absolute inset-0 bg-slate-950/30 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="relative flex h-full w-full max-w-4xl overflow-hidden border-l border-white/20 bg-slate-50/95 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/95">
        <section
          className={cn(
            'flex h-full w-[min(100%,20rem)] shrink-0 flex-col border-r border-slate-200/80 bg-white/95 dark:border-slate-800 dark:bg-slate-950/90',
            'absolute inset-y-0 left-0 z-10 lg:static',
            historyOpen ? 'flex' : 'hidden lg:flex',
          )}
        >
          <div className="border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Chat history
            </p>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search conversations"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none ring-brand-500 focus:ring-2 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={startNewChat}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <MessageSquarePlus className="h-4 w-4" />
              New chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-3">
            {historyLoading ? (
              <p className="px-3 py-6 text-sm text-slate-500">
                Loading history…
              </p>
            ) : null}
            {!historyLoading && historyGroups.length === 0 ? (
              <p className="px-3 py-6 text-sm text-slate-500">
                {query
                  ? 'No conversations match that search.'
                  : 'Your questions and answers will appear here.'}
              </p>
            ) : null}
            {historyGroups.map((group) => (
              <div key={group.label} className="mb-4">
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        'group relative rounded-xl px-3 py-2.5 transition',
                        conversationId === item.id
                          ? 'bg-brand-50 dark:bg-brand-950/40'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-900',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setConversationId(item.id);
                          setHistoryOpen(false);
                        }}
                        className="w-full text-left"
                      >
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                          {item.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-500">
                          {conversationPreview(item)}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {item.messageCount} message
                          {item.messageCount === 1 ? '' : 's'}
                          {item.updatedAt
                            ? ` · ${formatChatTime(item.updatedAt)}`
                            : ''}
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label="Remove conversation"
                        onClick={() => void handleDelete(item)}
                        className="absolute right-2 top-2 hidden rounded-lg p-1 text-slate-400 hover:bg-white hover:text-rose-500 group-hover:block dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
                onClick={() => setHistoryOpen((value) => !value)}
                aria-label="Toggle chat history"
              >
                <History className="h-4 w-4" />
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-500/20">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {activeTitle}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {AI_ASSISTANT_TAGLINE}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {creditBalance ? (
                <button
                  type="button"
                  onClick={() => setTopUpOpen(true)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
                    Number(creditBalance.balance) <=
                      Number(creditBalance.lowBalanceThreshold)
                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400',
                  )}
                >
                  <Coins className="h-3.5 w-3.5" />
                  {Number(creditBalance.balance).toLocaleString()} credits
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {briefing && localMessages.length === 0 ? (
            <div className="border-b border-slate-200/80 px-5 py-3 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {briefing.greeting}
              </p>
              {briefing.summary.length > 0 ? (
                <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {briefing.summary.slice(0, 3).map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5">
            {conversationId && threadLoading && localMessages.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading conversation…
              </div>
            ) : null}

            {localMessages.length === 0 && !threadLoading ? (
              <div className="mx-auto max-w-md rounded-3xl border border-dashed border-slate-200 bg-white/70 p-6 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
                <p className="font-medium text-slate-800 dark:text-slate-100">
                  Start a conversation
                </p>
                <p className="mt-1">
                  Ask about approvals, invoices, employees, or workflows.
                  Previous chats stay in history so you can reopen any question
                  and its answer.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {suggestedPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <AiAssistantMessageThread
                messages={localMessages}
                pending={chat.isPending}
                pendingConfirmations={conversation?.pendingConfirmations}
                onConfirm={(confirmation, confirmed) =>
                  void handleConfirm(confirmation, confirmed)
                }
                onEditPrompt={handleEditPrompt}
              />
            )}
          </div>

          <footer className="border-t border-slate-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-950/70">
            {creditBalance ? (
              <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  <Zap className="mr-1 inline h-3 w-3" />
                  {creditBalance.creditsPerPrompt} credit
                  {Number(creditBalance.creditsPerPrompt) !== 1 ? 's' : ''} per
                  prompt
                </span>
                <button
                  type="button"
                  onClick={() => setTopUpOpen(true)}
                  className={cn(
                    'font-medium hover:underline',
                    Number(creditBalance.balance) <=
                      Number(creditBalance.lowBalanceThreshold)
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-brand-600 dark:text-brand-400',
                  )}
                >
                  {Number(creditBalance.balance) <=
                  Number(creditBalance.lowBalanceThreshold)
                    ? 'Low balance — Top up'
                    : 'Top up credits'}
                </button>
              </div>
            ) : null}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(draft);
              }}
              className="flex items-end gap-2"
            >
              <textarea
                ref={composerRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void sendMessage(draft);
                  }
                }}
                rows={2}
                placeholder="Ask anything about your workspace…"
                className="min-h-[48px] flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none ring-brand-500 focus:ring-2 dark:border-slate-700 dark:bg-slate-900"
              />
              <Button type="submit" disabled={chat.isPending || !draft.trim()}>
                {chat.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </footer>
        </section>
      </aside>

      {topUpOpen ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center">
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            onClick={() => setTopUpOpen(false)}
          />
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Top Up Credits
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Current balance:{' '}
                  <strong>
                    {Number(creditBalance?.balance ?? 0).toLocaleString()}{' '}
                    credits
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTopUpOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(creditPacks ?? []).map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  disabled={
                    initiatePurchase.isPending || purchasingPackId === pack.id
                  }
                  onClick={async () => {
                    setPurchasingPackId(pack.id);
                    try {
                      const session = await initiatePurchase.mutateAsync({
                        packId: pack.id,
                      });
                      await loadPaystackScript();
                      openPaystackPopup({
                        accessCode: session.accessCode,
                        publicKey: session.publicKey,
                        email: session.email,
                        amount: session.amount,
                        reference: session.reference,
                        currency: session.currency,
                        onClose: () => setPurchasingPackId(null),
                        onSuccess: async (reference) => {
                          try {
                            const result = await verifyPurchase.mutateAsync({
                              reference,
                            });
                            notifyTransactionSuccess(
                              `${result.creditsAdded} credits added! Balance: ${Number(result.balance).toLocaleString()}`,
                            );
                            setTopUpOpen(false);
                          } catch (err) {
                            notifyTransactionError(
                              'Verification failed',
                              err instanceof Error
                                ? err.message
                                : 'Please contact support.',
                            );
                          } finally {
                            setPurchasingPackId(null);
                          }
                        },
                      });
                    } catch (error) {
                      setPurchasingPackId(null);
                      notifyTransactionError(
                        'Purchase failed',
                        error instanceof Error
                          ? error.message
                          : 'Please try again.',
                      );
                    }
                  }}
                  className="relative flex flex-col rounded-xl border border-slate-200 p-4 text-left transition hover:border-brand-500 hover:shadow-md dark:border-slate-700 dark:hover:border-brand-500"
                >
                  {pack.badge ? (
                    <span className="absolute -top-2.5 right-3 rounded-full bg-gradient-to-r from-brand-500 to-violet-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                      {pack.badge}
                    </span>
                  ) : null}
                  <p className="text-base font-bold text-slate-900 dark:text-white">
                    {pack.name}
                  </p>
                  {pack.description ? (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {pack.description}
                    </p>
                  ) : null}
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                      {Number(pack.totalCredits).toLocaleString()}
                    </span>
                    <span className="text-sm text-slate-500">credits</span>
                  </div>
                  {Number(pack.bonusCredits) > 0 ? (
                    <p className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <Check className="mr-0.5 inline h-3 w-3" />
                      Includes {Number(pack.bonusCredits).toLocaleString()}{' '}
                      bonus credits
                    </p>
                  ) : null}
                  <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {pack.currency === 'NGN' ? '₦' : pack.currency}{' '}
                    {Number(pack.price).toLocaleString()}
                  </p>
                </button>
              ))}
            </div>

            {!creditPacks || creditPacks.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No credit packs available. Contact your administrator.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
