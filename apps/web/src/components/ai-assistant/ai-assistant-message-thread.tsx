'use client';

import type { AiMessageDto, AiPendingConfirmationDto } from '@saas/types';
import { Button, cn } from '@saas/ui';
import { Bot, Check, Copy, Loader2, Pencil, User } from 'lucide-react';
import { useState } from 'react';
import { formatChatTime } from './ai-assistant-history';
import {
  AiAssistantMessageContent,
  assistantMessageHasToolResults,
} from './ai-assistant-message-content';

const COLLAPSE_CHARS = 480;
const COLLAPSE_LINES = 8;

function isLongContent(content: string) {
  return (
    content.length > COLLAPSE_CHARS ||
    content.split('\n').length > COLLAPSE_LINES
  );
}

function collapsedPreview(content: string) {
  const lines = content.split('\n');
  if (lines.length > COLLAPSE_LINES) {
    return `${lines.slice(0, COLLAPSE_LINES).join('\n')}…`;
  }

  const slice = content.slice(0, COLLAPSE_CHARS);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 320 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
}

async function copyToClipboard(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function AiAssistantMessageThread({
  messages,
  pending,
  pendingConfirmations,
  onConfirm,
  onEditPrompt,
}: {
  messages: AiMessageDto[];
  pending?: boolean;
  pendingConfirmations?: AiPendingConfirmationDto[];
  onConfirm?: (
    confirmation: AiPendingConfirmationDto,
    confirmed: boolean,
  ) => void;
  onEditPrompt?: (content: string) => void;
}) {
  return (
    <div className="space-y-4">
      {messages.map((message) => (
        <AiAssistantMessage
          key={message.id}
          message={message}
          onEditPrompt={onEditPrompt}
        />
      ))}

      {pending ? (
        <div className="flex items-center gap-2 pl-11 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Composing a reply…
        </div>
      ) : null}

      {pendingConfirmations?.map((confirmation) => (
        <div
          key={confirmation.id}
          className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm dark:border-amber-900/40 dark:bg-amber-950/20"
        >
          <p className="font-medium text-amber-900 dark:text-amber-200">
            Confirmation required
          </p>
          <p className="mt-1 text-slate-700 dark:text-slate-300">
            {confirmation.summary}
          </p>
          {onConfirm ? (
            <div className="mt-3 flex gap-2">
              <Button size="sm" onClick={() => onConfirm(confirmation, true)}>
                <Check className="h-4 w-4" />
                Confirm
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onConfirm(confirmation, false)}
              >
                Cancel
              </Button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function AiAssistantMessage({
  message,
  onEditPrompt,
}: {
  message: AiMessageDto;
  onEditPrompt?: (content: string) => void;
}) {
  const isUser = message.role === 'user';
  const hasToolResults =
    !isUser && assistantMessageHasToolResults(message.content);
  const canCollapse =
    !isUser && !hasToolResults && isLongContent(message.content);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const visibleContent =
    canCollapse && !expanded
      ? collapsedPreview(message.content)
      : message.content;

  async function handleCopy() {
    const copiedText = await copyToClipboard(message.content);
    if (!copiedText) {
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <article
      className={cn('flex gap-3', isUser ? 'flex-row-reverse' : 'flex-row')}
    >
      <div
        className={cn(
          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          isUser
            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
            : 'bg-gradient-to-br from-brand-500 to-brand-700 text-white',
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>
      <div
        className={cn(
          'space-y-1',
          isUser ? 'items-end' : 'items-start',
          hasToolResults ? 'w-full max-w-[min(100%,42rem)]' : 'max-w-[82%]',
        )}
      >
        <div
          className={cn(
            'rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm',
            isUser
              ? 'rounded-tr-md bg-brand-600 text-white'
              : 'rounded-tl-md border border-slate-200/80 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100',
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{visibleContent}</p>
          ) : (
            <AiAssistantMessageContent
              content={message.content}
              collapsed={canCollapse && !expanded}
            />
          )}
          {canCollapse ? (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="mt-3 inline-flex items-center rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-300 dark:hover:bg-brand-950/60"
            >
              {expanded ? 'Show less' : 'Show more'}
            </button>
          ) : null}
        </div>
        <div
          className={cn(
            'flex items-center gap-2 px-1',
            isUser ? 'justify-end' : 'justify-start',
          )}
        >
          <p className="text-[11px] text-slate-400">
            {isUser ? 'You' : 'Assistant'} · {formatChatTime(message.createdAt)}
          </p>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label={copied ? 'Copied' : 'Copy message'}
            >
              {copied ? (
                <Check className="h-3 w-3" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
            {isUser && onEditPrompt ? (
              <button
                type="button"
                onClick={() => onEditPrompt(message.content)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Edit prompt"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
