'use client';

import { ApiError } from '@saas/api-client';
import { useUpdateChatRoom } from '@saas/hooks';
import type { ChatRoomDto } from '@saas/types';
import { Button, Input, cn } from '@saas/ui';
import {
  AtSign,
  MoreHorizontal,
  PanelRight,
  Pencil,
  Users,
} from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';

export function ChatOptionsMenu({
  room,
  canManageGroup,
  infoOpen,
  onToggleInfo,
  onAddMembers,
  onStartMention,
}: {
  room: ChatRoomDto;
  canManageGroup: boolean;
  infoOpen: boolean;
  onToggleInfo: () => void;
  onAddMembers: () => void;
  onStartMention: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [name, setName] = useState(room.name ?? room.title);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const updateRoom = useUpdateChatRoom(room.id);
  const isGroup = room.type === 'group';

  useEffect(() => {
    setName(room.name ?? room.title);
  }, [room.id, room.name, room.title]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  async function onRename(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await updateRoom.mutateAsync({ name: name.trim() });
      setRenameOpen(false);
      setOpen(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not rename group',
      );
    }
  }

  return (
    <>
      <div ref={rootRef} className="relative">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label="Chat options"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
        {open ? (
          <div className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-2xl border border-white/60 bg-white/95 py-1 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/95">
            {isGroup && canManageGroup ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-brand-950/40"
                onClick={() => {
                  setRenameOpen(true);
                  setOpen(false);
                }}
              >
                <Pencil className="h-4 w-4 text-slate-400" />
                Edit group name
              </button>
            ) : null}
            {isGroup && canManageGroup ? (
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-brand-950/40"
                onClick={() => {
                  onAddMembers();
                  setOpen(false);
                }}
              >
                <Users className="h-4 w-4 text-slate-400" />
                Add members
              </button>
            ) : null}
            <button
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-brand-950/40"
              onClick={() => {
                onStartMention();
                setOpen(false);
              }}
            >
              <AtSign className="h-4 w-4 text-slate-400" />
              Mention someone
            </button>
            <button
              type="button"
              className={cn(
                'flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-brand-950/40',
                infoOpen && 'bg-brand-50/80 dark:bg-brand-950/30',
              )}
              onClick={() => {
                onToggleInfo();
                setOpen(false);
              }}
            >
              <PanelRight className="h-4 w-4 text-slate-400" />
              {infoOpen ? 'Hide details' : 'View details'}
            </button>
          </div>
        ) : null}
      </div>

      {renameOpen ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
          <form
            onSubmit={(event) => void onRename(event)}
            className="glass-card w-full max-w-md rounded-[1.75rem] p-5 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Edit group name
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Choose a clear name so teammates can find this conversation.
            </p>
            <div className="mt-4">
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Group name"
                maxLength={120}
                autoFocus
                required
              />
            </div>
            {error ? (
              <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRenameOpen(false);
                  setError(null);
                  setName(room.name ?? room.title);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateRoom.isPending || !name.trim()}
              >
                {updateRoom.isPending ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
