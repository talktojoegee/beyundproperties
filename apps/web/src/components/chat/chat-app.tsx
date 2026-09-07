'use client';

import { ApiError } from '@saas/api-client';
import {
  useAddChatRoomMembers,
  useChatDirectory,
  useChatMessages,
  useChatRooms,
  useCreateChatRoom,
  useMarkChatRead,
  useSendChatMessage,
  useUploadTenantMediaFiles,
} from '@saas/hooks';
import type { ChatMemberDto, ChatMessageDto, ChatRoomDto } from '@saas/types';
import { Button, Input, cn } from '@saas/ui';
import { useAuth } from '@saas/web-auth';
import {
  CheckCheck,
  FileAudio,
  FileText,
  ImageIcon,
  Loader2,
  MessageCircle,
  Paperclip,
  PanelRight,
  Plus,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ChatAvatar, ChatRoomAvatar } from './chat-avatar';
import { ChatEmojiPicker } from './chat-emoji-picker';
import { ChatInfoPanel } from './chat-info-panel';
import { ChatOptionsMenu } from './chat-options-menu';
import {
  formatBytes,
  getActiveMention,
  isAudioAttachment,
  isImageAttachment,
  memberLabel,
  mentionHandle,
  messageClock,
  previewSnippet,
  relativeTime,
  renderMessageBody,
  resolveChatAssetUrl,
} from './chat-utils';

type RoomFilter = 'all' | 'groups' | 'dms';

type ChatUploadItem = {
  id: string;
  name: string;
  size: number;
  type: string;
  previewUrl: string | null;
};

type ChatUploadState = {
  items: ChatUploadItem[];
  progress: number;
  phase: 'uploading' | 'sending';
};

function buildUploadItems(files: File[]): ChatUploadItem[] {
  return files.map((file, index) => ({
    id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
    name: file.name,
    size: file.size,
    type: file.type,
    previewUrl: file.type.startsWith('image/')
      ? URL.createObjectURL(file)
      : null,
  }));
}

function releaseUploadPreviews(items: ChatUploadItem[]) {
  for (const item of items) {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
  }
}

function UploadFileGlyph({ type }: { type: string }) {
  if (type.startsWith('image/')) {
    return <ImageIcon className="h-4 w-4 text-brand-600 dark:text-brand-400" />;
  }
  if (type.startsWith('audio/')) {
    return <FileAudio className="h-4 w-4 text-brand-600 dark:text-brand-400" />;
  }
  return <FileText className="h-4 w-4 text-brand-600 dark:text-brand-400" />;
}

function CreateChatDialog({
  open,
  onClose,
  directory,
}: {
  open: boolean;
  onClose: () => void;
  directory: ChatMemberDto[];
}) {
  const createRoom = useCreateChatRoom();
  const [mode, setMode] = useState<'dm' | 'group'>('dm');
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const filtered = directory.filter((member) => {
    const hay = `${memberLabel(member)} ${member.email}`.toLowerCase();
    return hay.includes(query.trim().toLowerCase());
  });

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (mode === 'dm') return new Set([id]);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await createRoom.mutateAsync({
        type: mode,
        name: mode === 'group' ? name.trim() : undefined,
        memberMembershipIds: [...selected],
      });
      setName('');
      setSelected(new Set());
      setQuery('');
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create chat');
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <form
        onSubmit={(event) => void onSubmit(event)}
        className="glass-card w-full max-w-md rounded-[1.75rem] p-5 shadow-2xl"
      >
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          New conversation
        </h2>
        <div className="mt-3 flex gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === 'dm' ? undefined : 'outline'}
            onClick={() => {
              setMode('dm');
              setSelected(new Set());
            }}
          >
            Direct message
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === 'group' ? undefined : 'outline'}
            onClick={() => setMode('group')}
          >
            Group
          </Button>
        </div>
        {mode === 'group' ? (
          <div className="mt-3">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Group name"
              required
            />
          </div>
        ) : null}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search people"
            className="w-full rounded-2xl border-0 bg-slate-100/90 py-2.5 pl-9 pr-3 text-sm outline-none ring-1 ring-transparent focus:ring-brand-300 dark:bg-slate-900/70"
          />
        </div>
        <div className="mt-3 max-h-56 space-y-1 overflow-y-auto rounded-2xl border border-white/50 bg-white/40 p-2 dark:border-white/10 dark:bg-slate-950/30">
          {filtered.length === 0 ? (
            <p className="p-2 text-sm text-slate-500">No teammates match.</p>
          ) : (
            filtered.map((member) => (
              <label
                key={member.membershipId}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-2xl px-2 py-2 transition',
                  selected.has(member.membershipId)
                    ? 'bg-brand-50 dark:bg-brand-950/40'
                    : 'hover:bg-white/80 dark:hover:bg-slate-900/60',
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={selected.has(member.membershipId)}
                  onChange={() => toggle(member.membershipId)}
                />
                <ChatAvatar member={member} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {memberLabel(member)}
                  </span>
                  <span className="block truncate text-[11px] text-slate-400">
                    {member.email}
                  </span>
                </span>
                <span
                  className={cn(
                    'h-4 w-4 rounded-full border-2',
                    selected.has(member.membershipId)
                      ? 'border-brand-600 bg-brand-600'
                      : 'border-slate-300',
                  )}
                />
              </label>
            ))
          )}
        </div>
        {error ? (
          <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createRoom.isPending || selected.size === 0}
          >
            {createRoom.isPending ? 'Creating…' : 'Create'}
          </Button>
        </div>
      </form>
    </div>
  );
}

function MessageBubble({
  message,
  mine,
  showSender,
}: {
  message: ChatMessageDto;
  mine: boolean;
  showSender: boolean;
}) {
  const parts = renderMessageBody(message.body);
  const images = message.attachments.filter(isImageAttachment);
  const audioFiles = message.attachments.filter(isAudioAttachment);
  const files = message.attachments.filter(
    (file) => !isImageAttachment(file) && !isAudioAttachment(file),
  );
  const readByPeers = Boolean(message.readByPeers);

  return (
    <div
      className={cn(
        'flex max-w-[min(100%,34rem)] gap-2.5',
        mine ? 'ml-auto flex-row-reverse' : 'mr-auto',
      )}
    >
      {!mine ? (
        <div className={cn('mt-auto shrink-0', !showSender && 'invisible')}>
          <ChatAvatar member={message.sender} size="sm" />
        </div>
      ) : null}
      <div className={cn('min-w-0', mine ? 'items-end' : 'items-start')}>
        {showSender && !mine ? (
          <p className="mb-1 px-1 text-xs font-semibold text-brand-700 dark:text-brand-300">
            {memberLabel(message.sender)}
          </p>
        ) : null}
        <div
          className={cn(
            'overflow-hidden rounded-[1.35rem] px-3.5 py-2.5 shadow-sm',
            mine
              ? 'rounded-br-md bg-brand-600 text-white'
              : 'rounded-bl-md bg-slate-100/95 text-slate-800 dark:bg-slate-800/90 dark:text-slate-100',
          )}
        >
          {parts.length > 0 ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
              {parts.map((part, index) =>
                part.type === 'mention' ? (
                  <span
                    key={`${message.id}-m-${index}`}
                    className={cn(
                      'font-semibold',
                      mine
                        ? 'text-amber-200'
                        : 'text-brand-600 dark:text-brand-300',
                    )}
                  >
                    {part.value}
                  </span>
                ) : (
                  <span key={`${message.id}-t-${index}`}>{part.value}</span>
                ),
              )}
            </p>
          ) : null}
          {images.length > 0 ? (
            <div
              className={cn(
                'grid gap-2',
                parts.length > 0 && 'mt-2',
                images.length > 1 && 'grid-cols-2',
              )}
            >
              {images.map((file) => {
                const src = resolveChatAssetUrl(file.url);
                return (
                  <a
                    key={file.id}
                    href={src}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-2xl bg-black/10"
                  >
                    <img
                      src={src}
                      alt={file.fileName}
                      className="max-h-64 w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none';
                        const fallback = event.currentTarget.nextElementSibling;
                        if (fallback instanceof HTMLElement) {
                          fallback.hidden = false;
                        }
                      }}
                    />
                    <span
                      hidden
                      className={cn(
                        'flex items-center gap-2 px-3 py-2 text-xs',
                        mine ? 'text-white/90' : 'text-slate-600',
                      )}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {file.fileName}
                    </span>
                  </a>
                );
              })}
            </div>
          ) : null}
          {audioFiles.length > 0 ? (
            <div
              className={cn(
                'space-y-2',
                (parts.length > 0 || images.length > 0) && 'mt-2',
              )}
            >
              {audioFiles.map((file) => (
                <div
                  key={file.id}
                  className={cn(
                    'rounded-2xl px-2.5 py-2',
                    mine ? 'bg-white/15' : 'bg-white/80 dark:bg-slate-900/50',
                  )}
                >
                  <audio
                    controls
                    preload="metadata"
                    className="w-full max-w-xs"
                    src={resolveChatAssetUrl(file.url)}
                  >
                    <a href={resolveChatAssetUrl(file.url)}>{file.fileName}</a>
                  </audio>
                  <p
                    className={cn(
                      'mt-1 truncate text-[10px]',
                      mine ? 'text-white/70' : 'text-slate-400',
                    )}
                  >
                    {file.fileName}
                    {file.fileSize ? ` · ${formatBytes(file.fileSize)}` : ''}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
          {files.length > 0 ? (
            <div
              className={cn(
                'space-y-1.5',
                (parts.length > 0 ||
                  images.length > 0 ||
                  audioFiles.length > 0) &&
                  'mt-2',
              )}
            >
              {files.map((file) => (
                <a
                  key={file.id}
                  href={resolveChatAssetUrl(file.url)}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(
                    'flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition',
                    mine
                      ? 'bg-white/15 hover:bg-white/25'
                      : 'bg-white/80 hover:bg-white dark:bg-slate-900/50 dark:hover:bg-slate-900',
                  )}
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span className="min-w-0 truncate">{file.fileName}</span>
                  {file.fileSize ? (
                    <span
                      className={cn(
                        'shrink-0 opacity-70',
                        mine ? 'text-white' : 'text-slate-400',
                      )}
                    >
                      {formatBytes(file.fileSize)}
                    </span>
                  ) : null}
                </a>
              ))}
            </div>
          ) : null}
          <div
            className={cn(
              'mt-1.5 flex items-center justify-end gap-1.5 text-[10px]',
              mine ? 'text-white/75' : 'text-slate-400',
            )}
          >
            <span>{messageClock(message.createdAt)}</span>
            {mine ? (
              <CheckCheck
                className={cn(
                  'h-3.5 w-3.5',
                  readByPeers ? 'text-sky-300' : 'text-white/55',
                )}
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

function ConversationPane({
  room,
  onRoomChange,
  infoOpen,
  onToggleInfo,
}: {
  room: ChatRoomDto;
  onRoomChange: (roomId: string | null) => void;
  infoOpen: boolean;
  onToggleInfo: () => void;
}) {
  const { user } = useAuth();
  const { data: messages = [], isLoading } = useChatMessages(room.id);
  const sendMessage = useSendChatMessage(room.id);
  const markRead = useMarkChatRead();
  const uploadFiles = useUploadTenantMediaFiles();
  const addMembers = useAddChatRoomMembers(room.id);
  const { data: directory = [] } = useChatDirectory();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [pendingMembers, setPendingMembers] = useState<Set<string>>(new Set());
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionStart, setMentionStart] = useState<number | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [uploadState, setUploadState] = useState<ChatUploadState | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const uploadPreviewRef = useRef<ChatUploadItem[]>([]);
  const busy = Boolean(uploadState) || sendMessage.isPending;

  useEffect(() => {
    void markRead.mutateAsync(room.id).catch(() => undefined);
  }, [room.id, messages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, room.id]);

  const existingMemberIds = useMemo(
    () => new Set(room.members.map((member) => member.membershipId)),
    [room.members],
  );
  const candidates = directory.filter(
    (member) => !existingMemberIds.has(member.membershipId),
  );
  const canManageGroup =
    room.type === 'group' &&
    room.members.some(
      (member) => member.userId === user?.id && member.role === 'admin',
    );

  const mentionCandidates = useMemo(() => {
    if (mentionQuery == null) return [];
    const q = mentionQuery.toLowerCase();
    return room.members
      .filter((member) => member.userId !== user?.id)
      .filter((member) => {
        const label = memberLabel(member).toLowerCase();
        const handle = mentionHandle(member).toLowerCase();
        const email = member.email.toLowerCase();
        return (
          !q || label.includes(q) || handle.includes(q) || email.includes(q)
        );
      })
      .slice(0, 8);
  }, [mentionQuery, room.members, user?.id]);

  useEffect(() => {
    setMentionIndex(0);
  }, [mentionQuery, room.id]);

  useEffect(() => {
    return () => {
      releaseUploadPreviews(uploadPreviewRef.current);
      uploadPreviewRef.current = [];
    };
  }, [room.id]);

  function syncMentionState(value: string, caret: number) {
    const active = getActiveMention(value, caret);
    if (!active) {
      setMentionQuery(null);
      setMentionStart(null);
      return;
    }
    setMentionStart(active.start);
    setMentionQuery(active.query);
  }

  function insertMention(member: (typeof room.members)[number]) {
    const handle = mentionHandle(member);
    const start = mentionStart ?? body.length;
    const caret = composerRef.current?.selectionStart ?? body.length;
    const before = body.slice(0, start);
    const after = body.slice(caret);
    const next = `${before}@${handle} ${after}`;
    setBody(next);
    setMentionQuery(null);
    setMentionStart(null);
    requestAnimationFrame(() => {
      const el = composerRef.current;
      if (!el) return;
      const pos = before.length + handle.length + 2;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  }

  function startMentionFromMenu() {
    const el = composerRef.current;
    const caret = el?.selectionStart ?? body.length;
    const needsSpace = caret > 0 && !/\s$/.test(body.slice(0, caret));
    const insertion = `${needsSpace ? ' ' : ''}@`;
    const next = `${body.slice(0, caret)}${insertion}${body.slice(caret)}`;
    const nextCaret = caret + insertion.length;
    setBody(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(nextCaret, nextCaret);
      syncMentionState(next, nextCaret);
    });
  }

  async function handleSend(event?: FormEvent) {
    event?.preventDefault();
    if (uploadState) return;
    const text = body.trim();
    if (!text) return;
    setError(null);
    try {
      await sendMessage.mutateAsync({ body: text, mediaFileIds: [] });
      setBody('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to send');
    }
  }

  async function handleAttach(files: FileList | null) {
    if (!files?.length || uploadState) return;
    setError(null);
    const selected = Array.from(files).slice(0, 5);
    const oversizedAudio = selected.find(
      (file) => file.type.startsWith('audio/') && file.size > 10 * 1024 * 1024,
    );
    if (oversizedAudio) {
      setError('Audio files must be 10MB or smaller');
      return;
    }

    const items = buildUploadItems(selected);
    uploadPreviewRef.current = items;
    setUploadState({ items, progress: 0, phase: 'uploading' });

    try {
      const uploaded = await uploadFiles.mutateAsync({
        files: selected,
        onUploadProgress: (percent) => {
          setUploadState((current) =>
            current
              ? { ...current, progress: percent, phase: 'uploading' }
              : current,
          );
        },
      });
      setUploadState((current) =>
        current ? { ...current, progress: 100, phase: 'sending' } : current,
      );
      const mediaFileIds = uploaded.map((file) => file.id);
      await sendMessage.mutateAsync({
        body: body.trim(),
        mediaFileIds,
      });
      setBody('');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'File share failed. Ensure Media is active.',
      );
    } finally {
      releaseUploadPreviews(uploadPreviewRef.current);
      uploadPreviewRef.current = [];
      setUploadState(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleAddMembers() {
    if (pendingMembers.size === 0) return;
    setError(null);
    try {
      await addMembers.mutateAsync({
        memberMembershipIds: [...pendingMembers],
      });
      setPendingMembers(new Set());
      setShowAddMembers(false);
      onRoomChange(room.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add members');
    }
  }

  const subtitle =
    room.type === 'group'
      ? `${room.members.length} members`
      : room.members.find((member) => member.userId !== user?.id)?.email ||
        'Direct message';

  return (
    <div className="flex h-full min-h-0 flex-1 gap-3">
      <section className="glass-card flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[1.75rem]">
        <header className="flex items-center justify-between gap-3 border-b border-white/50 px-5 py-4 dark:border-white/10">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {room.title}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {room.type === 'group' ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label="Add members"
                onClick={() => setShowAddMembers((value) => !value)}
              >
                <Users className="h-4 w-4" />
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Toggle details"
              onClick={onToggleInfo}
              className={cn(
                infoOpen && 'bg-brand-50 text-brand-700 dark:bg-brand-950/40',
              )}
            >
              <PanelRight className="h-4 w-4" />
            </Button>
            <ChatOptionsMenu
              room={room}
              canManageGroup={canManageGroup}
              infoOpen={infoOpen}
              onToggleInfo={onToggleInfo}
              onAddMembers={() => setShowAddMembers(true)}
              onStartMention={startMentionFromMenu}
            />
          </div>
        </header>

        {showAddMembers ? (
          <div className="border-b border-white/50 bg-brand-50/40 px-4 py-3 dark:border-white/10 dark:bg-brand-950/20">
            <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              Add teammates to this group
            </p>
            <div className="max-h-32 space-y-1 overflow-y-auto">
              {candidates.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Everyone is already here.
                </p>
              ) : (
                candidates.map((member) => (
                  <label
                    key={member.membershipId}
                    className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-white/70 dark:hover:bg-slate-900/40"
                  >
                    <input
                      type="checkbox"
                      checked={pendingMembers.has(member.membershipId)}
                      onChange={() =>
                        setPendingMembers((prev) => {
                          const next = new Set(prev);
                          if (next.has(member.membershipId)) {
                            next.delete(member.membershipId);
                          } else {
                            next.add(member.membershipId);
                          }
                          return next;
                        })
                      }
                    />
                    <ChatAvatar member={member} size="sm" />
                    {memberLabel(member)}
                  </label>
                ))
              )}
            </div>
            <Button
              type="button"
              size="sm"
              className="mt-2"
              disabled={addMembers.isPending || pendingMembers.size === 0}
              onClick={() => void handleAddMembers()}
            >
              Save members
            </Button>
          </div>
        ) : null}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((key) => (
                <div
                  key={key}
                  className="h-16 w-2/3 animate-pulse rounded-3xl bg-slate-100/80 dark:bg-slate-800/50"
                />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-3xl bg-brand-50 text-brand-600 dark:bg-brand-950/40">
                <MessageCircle className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Start the conversation
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Say hello, drop an emoji, or share a file from Media.
              </p>
            </div>
          ) : (
            messages.map((message, index) => {
              const mine = message.sender.userId === user?.id;
              const prev = messages[index - 1];
              const showSender =
                !mine &&
                (!prev ||
                  prev.sender.membershipId !== message.sender.membershipId);
              return (
                <MessageBubble
                  key={message.id}
                  message={message}
                  mine={mine}
                  showSender={showSender}
                />
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(event) => void handleSend(event)}
          className="border-t border-white/50 px-3 py-3 dark:border-white/10 sm:px-4"
        >
          {error ? (
            <p className="mb-2 px-1 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          ) : null}
          {uploadState ? (
            <div
              className="mb-3 overflow-hidden rounded-2xl border border-brand-200/70 bg-gradient-to-b from-brand-50/90 to-white/90 p-3 shadow-sm dark:border-brand-500/20 dark:from-brand-950/40 dark:to-slate-950/70"
              role="status"
              aria-live="polite"
              aria-busy="true"
            >
              <div className="mb-2.5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600/10 text-brand-700 dark:bg-brand-400/15 dark:text-brand-300">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                      {uploadState.phase === 'uploading'
                        ? uploadState.items.length === 1
                          ? 'Uploading attachment'
                          : `Uploading ${uploadState.items.length} attachments`
                        : 'Sending message'}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {uploadState.phase === 'uploading'
                        ? `${uploadState.progress}% complete`
                        : 'Almost done…'}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold tabular-nums text-brand-700 ring-1 ring-brand-200/80 dark:bg-slate-900/70 dark:text-brand-300 dark:ring-brand-500/30">
                  {uploadState.phase === 'uploading'
                    ? `${uploadState.progress}%`
                    : '…'}
                </span>
              </div>

              <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-brand-100 dark:bg-brand-950/60">
                <div
                  className={cn(
                    'h-full rounded-full bg-brand-600 transition-[width] duration-200 ease-out dark:bg-brand-400',
                    uploadState.phase === 'sending' && 'animate-pulse',
                  )}
                  style={{
                    width:
                      uploadState.phase === 'sending'
                        ? '100%'
                        : `${Math.max(uploadState.progress, 4)}%`,
                  }}
                />
              </div>

              <ul className="flex gap-2 overflow-x-auto pb-0.5">
                {uploadState.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex min-w-[9.5rem] max-w-[12rem] shrink-0 items-center gap-2 rounded-xl bg-white/85 px-2 py-1.5 ring-1 ring-slate-200/70 dark:bg-slate-900/70 dark:ring-white/10"
                  >
                    {item.previewUrl ? (
                      <img
                        src={item.previewUrl}
                        alt=""
                        className="h-9 w-9 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                        <UploadFileGlyph type={item.type} />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                        {item.name}
                      </span>
                      <span className="block text-[10px] text-slate-400">
                        {formatBytes(item.size)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="relative flex items-end gap-2 rounded-full bg-white/85 p-1.5 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-950/60 dark:ring-white/10">
            {mentionQuery != null && mentionCandidates.length > 0 ? (
              <div className="absolute bottom-full left-2 right-2 z-20 mb-2 max-h-56 overflow-y-auto rounded-2xl border border-white/70 bg-white/95 p-1.5 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/95">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Mention
                </p>
                {mentionCandidates.map((member, index) => (
                  <button
                    key={member.membershipId}
                    type="button"
                    className={cn(
                      'flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left',
                      index === mentionIndex
                        ? 'bg-brand-50 dark:bg-brand-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60',
                    )}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      insertMention(member);
                    }}
                  >
                    <ChatAvatar member={member} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                        {memberLabel(member)}
                      </span>
                      <span className="block truncate text-[11px] text-slate-400">
                        @{mentionHandle(member)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            <ChatEmojiPicker
              onSelect={(emoji) => setBody((value) => `${value}${emoji}`)}
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label={uploadState ? 'Uploading attachment' : 'Attach file'}
              className="rounded-full"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadState ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Paperclip className="h-4 w-4" />
              )}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              multiple
              accept="image/png,image/jpeg,image/webp,audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg,audio/aac,.mp3,.m4a,.wav,.ogg,.aac,.pdf,.doc,.docx,.xls,.xlsx,.csv"
              disabled={busy}
              onChange={(event) => void handleAttach(event.target.files)}
            />
            <textarea
              ref={composerRef}
              value={body}
              disabled={Boolean(uploadState)}
              onChange={(event) => {
                const value = event.target.value;
                setBody(value);
                syncMentionState(value, event.target.selectionStart);
              }}
              onClick={(event) =>
                syncMentionState(body, event.currentTarget.selectionStart)
              }
              onSelect={(event) =>
                syncMentionState(body, event.currentTarget.selectionStart)
              }
              rows={1}
              placeholder={
                uploadState
                  ? uploadState.phase === 'uploading'
                    ? 'Uploading…'
                    : 'Sending…'
                  : 'Your message'
              }
              className="max-h-28 min-h-[40px] flex-1 resize-none bg-transparent px-1 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-100"
              onKeyDown={(event) => {
                if (busy) return;
                if (mentionQuery != null && mentionCandidates.length > 0) {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setMentionIndex(
                      (index) => (index + 1) % mentionCandidates.length,
                    );
                    return;
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setMentionIndex(
                      (index) =>
                        (index - 1 + mentionCandidates.length) %
                        mentionCandidates.length,
                    );
                    return;
                  }
                  if (event.key === 'Enter' || event.key === 'Tab') {
                    event.preventDefault();
                    const selected = mentionCandidates[mentionIndex];
                    if (selected) insertMention(selected);
                    return;
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    setMentionQuery(null);
                    setMentionStart(null);
                    return;
                  }
                }
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void handleSend();
                }
              }}
            />
            <Button
              type="submit"
              size="sm"
              className="h-10 w-10 shrink-0 rounded-full p-0"
              disabled={busy || !body.trim()}
              aria-label="Send"
            >
              {sendMessage.isPending && !uploadState ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </form>
      </section>

      {infoOpen ? (
        <div className="hidden min-h-0 xl:flex">
          <ChatInfoPanel
            room={room}
            messages={messages}
            currentUserId={user?.id}
            onClose={onToggleInfo}
            onAddMembers={
              room.type === 'group' ? () => setShowAddMembers(true) : undefined
            }
          />
        </div>
      ) : null}

      {infoOpen ? (
        <div className="fixed inset-0 z-30 flex justify-end bg-slate-950/35 p-3 backdrop-blur-sm xl:hidden">
          <div className="h-full w-full max-w-sm">
            <ChatInfoPanel
              room={room}
              messages={messages}
              currentUserId={user?.id}
              onClose={onToggleInfo}
              onAddMembers={
                room.type === 'group'
                  ? () => {
                      setShowAddMembers(true);
                      onToggleInfo();
                    }
                  : undefined
              }
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ChatApp() {
  const { data: rooms = [], isLoading } = useChatRooms();
  const { data: directory = [] } = useChatDirectory();
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<RoomFilter>('all');
  const [infoOpen, setInfoOpen] = useState(true);

  const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((room) => {
      if (filter === 'groups' && room.type !== 'group') return false;
      if (filter === 'dms' && room.type !== 'dm') return false;
      if (!q) return true;
      const hay =
        `${room.title} ${previewSnippet(room.lastMessage)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rooms, search, filter]);

  useEffect(() => {
    if (selectedRoomId || !rooms[0]) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 640px)').matches
    ) {
      setSelectedRoomId(rooms[0].id);
    }
  }, [rooms, selectedRoomId]);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      void Notification.requestPermission();
    }
  }, []);

  const previousUnread = useRef(0);
  useEffect(() => {
    const total = rooms.reduce((sum, room) => sum + room.unreadCount, 0);
    if (
      total > previousUnread.current &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      document.visibilityState === 'hidden'
    ) {
      new Notification('New chat message', {
        body: 'You have unread messages in Chat.',
      });
    }
    previousUnread.current = total;
  }, [rooms]);

  const totalUnread = rooms.reduce((sum, room) => sum + room.unreadCount, 0);

  return (
    <>
      <div className="flex h-[calc(100dvh-8.5rem)] min-h-[560px] gap-3">
        <aside
          className={cn(
            'glass-card min-w-0 flex-col overflow-hidden rounded-[1.75rem] sm:w-[300px] sm:shrink-0 lg:w-[320px]',
            selectedRoomId ? 'hidden sm:flex' : 'flex w-full',
          )}
        >
          <div className="space-y-3 px-4 pb-2 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Messages
                </p>
                {totalUnread > 0 ? (
                  <p className="text-[11px] text-slate-500">
                    {totalUnread} unread
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">All caught up</p>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                className="h-9 w-9 rounded-full p-0"
                onClick={() => setCreateOpen(true)}
                aria-label="New chat"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search"
                className="w-full rounded-full border-0 bg-slate-100/90 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-brand-300 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:bg-slate-900"
              />
            </div>

            <div className="flex gap-1.5">
              {(
                [
                  ['all', 'All chats'],
                  ['groups', 'Groups'],
                  ['dms', 'Direct'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-[11px] font-semibold transition',
                    filter === value
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-white/60 text-slate-500 hover:bg-white dark:bg-slate-900/50 dark:text-slate-400',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
            {isLoading ? (
              <div className="space-y-2 px-2 py-2">
                {[0, 1, 2, 3].map((key) => (
                  <div
                    key={key}
                    className="h-16 animate-pulse rounded-2xl bg-slate-100/80 dark:bg-slate-800/40"
                  />
                ))}
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <MessageCircle className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                <p className="text-sm text-slate-500">
                  {rooms.length === 0
                    ? 'Start a DM or create a group to begin.'
                    : 'No conversations match your search.'}
                </p>
              </div>
            ) : (
              filteredRooms.map((room) => {
                const active = selectedRoom?.id === room.id;
                const stamp = relativeTime(
                  room.lastMessage?.createdAt ?? room.updatedAt,
                );
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoomId(room.id)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-[1.25rem] px-3 py-2.5 text-left transition',
                      active
                        ? 'bg-brand-50 shadow-sm dark:bg-brand-950/35'
                        : 'hover:bg-white/70 dark:hover:bg-slate-900/50',
                    )}
                  >
                    <div className="relative shrink-0">
                      <ChatRoomAvatar title={room.title} seed={room.id} />
                      {room.type === 'group' ? (
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-brand-600 shadow dark:bg-slate-900">
                          <Users className="h-2.5 w-2.5" />
                        </span>
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {room.title}
                        </p>
                        <span className="shrink-0 text-[10px] font-medium text-slate-400">
                          {stamp}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <p className="min-w-0 flex-1 truncate text-xs text-slate-500">
                          {previewSnippet(room.lastMessage)}
                        </p>
                        {room.unreadCount > 0 ? (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 px-1.5 text-[10px] font-bold text-white">
                            {room.unreadCount > 99 ? '99+' : room.unreadCount}
                          </span>
                        ) : room.lastMessage ? (
                          <CheckCheck
                            className={cn(
                              'h-3.5 w-3.5 shrink-0',
                              room.lastMessage.readByPeers
                                ? 'text-sky-500'
                                : 'text-slate-300',
                            )}
                          />
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div
          className={cn(
            'min-h-0 min-w-0 flex-1 flex-col',
            selectedRoomId ? 'flex' : 'hidden sm:flex',
          )}
        >
          {selectedRoomId ? (
            <button
              type="button"
              className="mb-2 self-start text-sm font-medium text-brand-700 sm:hidden"
              onClick={() => setSelectedRoomId(null)}
            >
              ← Back to chats
            </button>
          ) : null}
          {selectedRoom ? (
            <ConversationPane
              room={selectedRoom}
              onRoomChange={setSelectedRoomId}
              infoOpen={infoOpen}
              onToggleInfo={() => setInfoOpen((value) => !value)}
            />
          ) : (
            <div className="glass-card flex flex-1 flex-col items-center justify-center rounded-[1.75rem] px-6 text-center">
              <MessageCircle className="mb-3 h-12 w-12 text-slate-300" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Select a conversation
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Or create a new group / DM to get started.
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-4"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                New chat
              </Button>
            </div>
          )}
        </div>
      </div>

      <CreateChatDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        directory={directory}
      />
    </>
  );
}
