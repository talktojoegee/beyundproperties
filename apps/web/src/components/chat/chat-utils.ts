import type {
  ChatAttachmentDto,
  ChatMemberDto,
  ChatMessageDto,
} from '@saas/types';

export function resolveChatAssetUrl(path: string): string {
  if (!path) return path;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const apiBase =
    process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3002/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  if (path.startsWith('/')) {
    return `${origin}${path}`;
  }
  // Bare S3 keys should not reach the browser; still prefix safely.
  return `${origin}/${path}`;
}
export function memberLabel(
  member: Pick<ChatMemberDto, 'firstName' | 'lastName' | 'email'>,
): string {
  const name = [member.firstName, member.lastName].filter(Boolean).join(' ');
  return name || member.email;
}

/** Handle suitable for @mentions (matches /@[\w.-]+/). */
export function mentionHandle(
  member: Pick<ChatMemberDto, 'firstName' | 'lastName' | 'email'>,
): string {
  const first = (member.firstName ?? '').replace(/[^\w]/g, '');
  const last = (member.lastName ?? '').replace(/[^\w]/g, '');
  if (first && last) return `${first}.${last}`;
  if (first) return first;
  const local = member.email.split('@')[0] ?? 'user';
  return local.replace(/[^\w.-]/g, '') || 'user';
}

export function memberInitials(
  member: Pick<ChatMemberDto, 'firstName' | 'lastName' | 'email'>,
): string {
  const first = member.firstName?.trim()?.[0];
  const last = member.lastName?.trim()?.[0];
  if (first && last) return `${first}${last}`.toUpperCase();
  if (first) return first.toUpperCase();
  return (member.email?.[0] ?? '?').toUpperCase();
}

const AVATAR_TONES = [
  'from-rose-500 to-brand-700',
  'from-amber-500 to-orange-700',
  'from-emerald-500 to-teal-700',
  'from-sky-500 to-blue-700',
  'from-violet-500 to-indigo-700',
  'from-fuchsia-500 to-pink-700',
] as const;

export function avatarTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash + seed.charCodeAt(i) * (i + 1)) % AVATAR_TONES.length;
  }
  return AVATAR_TONES[hash] ?? AVATAR_TONES[0];
}

export function relativeTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (seconds < 60) return `${Math.max(seconds, 1)}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(iso).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

export function messageClock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isImageAttachment(file: ChatAttachmentDto): boolean {
  if (file.mimeType?.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(file.fileName);
}

export function isVideoAttachment(file: ChatAttachmentDto): boolean {
  if (file.mimeType?.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|m4v)$/i.test(file.fileName);
}

export function isAudioAttachment(file: ChatAttachmentDto): boolean {
  if (file.mimeType?.startsWith('audio/')) return true;
  return /\.(mp3|wav|m4a|ogg|aac)$/i.test(file.fileName);
}

export function previewSnippet(
  message: ChatMessageDto | null | undefined,
): string {
  if (!message) return 'No messages yet';
  const text = message.body?.trim();
  if (text) return text;
  if (!message.attachments.length) return 'No messages yet';
  if (message.attachments.some(isImageAttachment)) return 'Photo';
  if (message.attachments.some(isVideoAttachment)) return 'Video';
  if (message.attachments.some(isAudioAttachment)) return 'Audio';
  return message.attachments.length === 1
    ? message.attachments[0]?.fileName || 'Attachment'
    : `${message.attachments.length} files`;
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const MENTION_RE = /(@[\w.-]+)/g;

export function renderMessageBody(
  body: string,
): Array<{ type: 'text' | 'mention'; value: string }> {
  if (!body) return [];
  return body
    .split(MENTION_RE)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('@')
        ? { type: 'mention' as const, value: part }
        : { type: 'text' as const, value: part },
    );
}

/** Active @query before the caret, if any. */
export function getActiveMention(
  value: string,
  caret: number,
): { start: number; query: string } | null {
  const before = value.slice(0, caret);
  const match = before.match(/(^|[\s([{])@([\w.-]*)$/);
  if (!match || match.index == null) return null;
  const atIndex = match.index + (match[1]?.length ?? 0);
  return { start: atIndex, query: match[2] ?? '' };
}
