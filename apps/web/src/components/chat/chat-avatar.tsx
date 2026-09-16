'use client';

import { cn } from '@saas/ui';
import type { ChatMemberDto } from '@saas/types';
import { avatarTone, memberInitials } from './chat-utils';

export function ChatAvatar({
  member,
  size = 'md',
  className,
}: {
  member: Pick<
    ChatMemberDto,
    'firstName' | 'lastName' | 'email' | 'avatarUrl' | 'userId' | 'membershipId'
  >;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-[10px]'
      : size === 'lg'
        ? 'h-12 w-12 text-sm'
        : 'h-10 w-10 text-xs';

  if (member.avatarUrl) {
    return (
      <img
        src={member.avatarUrl}
        alt=""
        className={cn(
          'shrink-0 rounded-2xl object-cover ring-2 ring-white/80 dark:ring-slate-900/80',
          sizeClass,
          className,
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-semibold text-white shadow-sm ring-2 ring-white/80 dark:ring-slate-900/80',
        sizeClass,
        avatarTone(member.membershipId || member.userId || member.email),
        className,
      )}
      aria-hidden
    >
      {memberInitials(member)}
    </div>
  );
}

export function ChatRoomAvatar({
  title,
  seed,
  size = 'md',
  className,
}: {
  title: string;
  seed: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-[10px]'
      : size === 'lg'
        ? 'h-12 w-12 text-sm'
        : 'h-10 w-10 text-xs';
  const initials =
    title
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || '?';

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-semibold text-white shadow-sm ring-2 ring-white/70 dark:ring-slate-900/70',
        sizeClass,
        avatarTone(seed),
        className,
      )}
      aria-hidden
    >
      {initials}
    </div>
  );
}
