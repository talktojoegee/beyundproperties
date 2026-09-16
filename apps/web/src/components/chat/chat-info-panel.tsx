'use client';

import type {
  ChatAttachmentDto,
  ChatMessageDto,
  ChatMemberDto,
  ChatRoomDto,
} from '@saas/types';
import { Button, cn } from '@saas/ui';
import {
  ChevronDown,
  FileAudio,
  FileText,
  Film,
  ImageIcon,
  Link2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ChatAvatar } from './chat-avatar';
import {
  formatBytes,
  isAudioAttachment,
  isImageAttachment,
  isVideoAttachment,
  memberLabel,
  resolveChatAssetUrl,
} from './chat-utils';

type FileBucket = 'photos' | 'videos' | 'files' | 'audio' | 'links';

function bucketFor(file: ChatAttachmentDto): FileBucket {
  if (isImageAttachment(file)) return 'photos';
  if (isVideoAttachment(file)) return 'videos';
  if (isAudioAttachment(file)) return 'audio';
  return 'files';
}

const BUCKET_META: Record<
  FileBucket,
  { label: string; icon: typeof ImageIcon }
> = {
  photos: { label: 'Photos', icon: ImageIcon },
  videos: { label: 'Videos', icon: Film },
  files: { label: 'Files', icon: FileText },
  audio: { label: 'Audio files', icon: FileAudio },
  links: { label: 'Shared links', icon: Link2 },
};

export function ChatInfoPanel({
  room,
  messages,
  currentUserId,
  onClose,
  onAddMembers,
}: {
  room: ChatRoomDto;
  messages: ChatMessageDto[];
  currentUserId: string | null | undefined;
  onClose: () => void;
  onAddMembers?: () => void;
}) {
  const [openBucket, setOpenBucket] = useState<FileBucket | null>('photos');

  const buckets = useMemo(() => {
    const map: Record<FileBucket, ChatAttachmentDto[]> = {
      photos: [],
      videos: [],
      files: [],
      audio: [],
      links: [],
    };
    for (const message of messages) {
      for (const file of message.attachments) {
        map[bucketFor(file)].push(file);
      }
      const urls = message.body.match(/https?:\/\/[^\s]+/g) ?? [];
      for (const url of urls) {
        map.links.push({
          id: `${message.id}-${url}`,
          mediaFileId: '',
          fileName: url,
          mimeType: 'text/uri-list',
          fileSize: null,
          url,
        });
      }
    }
    return map;
  }, [messages]);

  return (
    <aside className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden xl:w-[300px]">
      <div className="glass-card-nested flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.5rem]">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {room.type === 'group' ? 'Group info' : 'Chat info'}
            </p>
            <p className="text-xs text-slate-500">Shared media & files</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-white/70 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Close info"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          {(Object.keys(BUCKET_META) as FileBucket[]).map((key) => {
            const meta = BUCKET_META[key];
            const items = buckets[key];
            const Icon = meta.icon;
            const open = openBucket === key;
            return (
              <div
                key={key}
                className="rounded-2xl bg-white/50 dark:bg-slate-950/30"
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
                  onClick={() => setOpenBucket(open ? null : key)}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                    {items.length} {meta.label.toLowerCase()}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-slate-400 transition',
                      open && 'rotate-180',
                    )}
                  />
                </button>
                {open && items.length > 0 ? (
                  <div className="px-3 pb-3">
                    {key === 'photos' ? (
                      <div className="grid grid-cols-3 gap-1.5">
                        {items.slice(0, 9).map((file) => (
                          <a
                            key={file.id}
                            href={resolveChatAssetUrl(file.url)}
                            target="_blank"
                            rel="noreferrer"
                            className="aspect-square overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800"
                          >
                            <img
                              src={resolveChatAssetUrl(file.url)}
                              alt={file.fileName}
                              className="h-full w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    ) : key === 'audio' ? (
                      <ul className="space-y-2">
                        {items.slice(0, 12).map((file) => (
                          <li
                            key={file.id}
                            className="rounded-xl bg-white/70 px-2 py-2 dark:bg-slate-900/50"
                          >
                            <audio
                              controls
                              preload="metadata"
                              className="w-full"
                              src={resolveChatAssetUrl(file.url)}
                            />
                            <p className="mt-1 truncate text-[11px] text-slate-500">
                              {file.fileName}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <ul className="space-y-1.5">
                        {items.slice(0, 12).map((file) => (
                          <li key={file.id}>
                            <a
                              href={resolveChatAssetUrl(file.url)}
                              target="_blank"
                              rel="noreferrer"
                              className="block truncate rounded-xl px-2 py-1.5 text-xs text-brand-700 hover:bg-white/80 dark:text-brand-300 dark:hover:bg-slate-900/60"
                            >
                              {file.fileName}
                              {file.fileSize ? (
                                <span className="ml-1 text-slate-400">
                                  · {formatBytes(file.fileSize)}
                                </span>
                              ) : null}
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
                {open && items.length === 0 ? (
                  <p className="px-3 pb-3 text-xs text-slate-400">
                    Nothing shared yet.
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass-card-nested flex max-h-[42%] min-h-[180px] flex-col overflow-hidden rounded-[1.5rem] bg-brand-50/40 dark:bg-brand-950/20">
        <div className="flex items-center justify-between px-4 py-3">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {room.members.length}{' '}
            {room.members.length === 1 ? 'member' : 'members'}
          </p>
          {room.type === 'group' && onAddMembers ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onAddMembers}
            >
              Add
            </Button>
          ) : null}
        </div>
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          {room.members.map((member) => (
            <MemberRow
              key={member.membershipId}
              member={member}
              isYou={member.userId === currentUserId}
            />
          ))}
        </ul>
      </div>
    </aside>
  );
}

function MemberRow({
  member,
  isYou,
}: {
  member: ChatMemberDto;
  isYou: boolean;
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl px-2 py-2 hover:bg-white/70 dark:hover:bg-slate-900/40">
      <ChatAvatar member={member} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
          {memberLabel(member)}
          {isYou ? (
            <span className="ml-1 text-xs font-normal text-slate-400">
              (you)
            </span>
          ) : null}
        </p>
        <p className="truncate text-[11px] text-slate-400">{member.email}</p>
      </div>
      {member.role === 'admin' ? (
        <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">
          admin
        </span>
      ) : null}
    </li>
  );
}
