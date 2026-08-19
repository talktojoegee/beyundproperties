import type { AiConversationSummaryDto } from '@saas/types';

export type HistoryGroupLabel = 'Today' | 'Yesterday' | 'Previous 7 days' | 'Older';

export interface ConversationHistoryGroup {
  label: HistoryGroupLabel;
  items: AiConversationSummaryDto[];
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next.getTime();
}

export function groupConversationsByRecency(
  conversations: AiConversationSummaryDto[],
): ConversationHistoryGroup[] {
  const now = new Date();
  const today = startOfDay(now);
  const yesterday = today - 86_400_000;
  const week = today - 7 * 86_400_000;

  const buckets: Record<HistoryGroupLabel, AiConversationSummaryDto[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Older: [],
  };

  for (const item of conversations) {
    const stamp = startOfDay(new Date(item.updatedAt));
    if (stamp >= today) {
      buckets.Today.push(item);
    } else if (stamp >= yesterday) {
      buckets.Yesterday.push(item);
    } else if (stamp >= week) {
      buckets['Previous 7 days'].push(item);
    } else {
      buckets.Older.push(item);
    }
  }

  return (Object.keys(buckets) as HistoryGroupLabel[])
    .map((label) => ({ label, items: buckets[label] }))
    .filter((group) => group.items.length > 0);
}

export function formatChatTime(iso: string | null | undefined) {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });

  if (sameDay) {
    return time;
  }

  return `${date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })} · ${time}`;
}

export function conversationPreview(item: AiConversationSummaryDto) {
  const preview = item.lastMessagePreview?.trim();
  if (!preview) {
    return 'No messages yet';
  }
  const prefix =
    item.lastMessageRole === 'assistant'
      ? 'Assistant: '
      : item.lastMessageRole === 'user'
        ? 'You: '
        : '';
  return `${prefix}${preview}`;
}
