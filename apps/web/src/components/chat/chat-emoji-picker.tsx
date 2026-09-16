'use client';

import { Button, cn } from '@saas/ui';
import { Smile } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const EMOJI_SET = [
  '😀',
  '😁',
  '😂',
  '🤣',
  '😊',
  '😍',
  '😘',
  '😎',
  '🤔',
  '😅',
  '😢',
  '😭',
  '😡',
  '👍',
  '👎',
  '👏',
  '🙏',
  '🔥',
  '✨',
  '🎉',
  '✅',
  '❌',
  '📎',
  '📄',
  '🏠',
  '🔑',
  '💼',
  '📅',
  '⏰',
  '💬',
];

export function ChatEmojiPicker({
  onSelect,
}: {
  onSelect: (emoji: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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

  return (
    <div ref={rootRef} className="relative">
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-label="Insert emoji"
        className="rounded-full"
        onClick={() => setOpen((value) => !value)}
      >
        <Smile className="h-4 w-4" />
      </Button>
      {open ? (
        <div
          className={cn(
            'absolute bottom-full left-0 z-20 mb-2 grid w-60 grid-cols-6 gap-1 rounded-3xl border border-white/70 bg-white/95 p-2.5 shadow-xl backdrop-blur-md dark:border-white/10 dark:bg-slate-900/95',
          )}
        >
          {EMOJI_SET.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className="rounded-xl p-1.5 text-lg transition hover:bg-brand-50 dark:hover:bg-slate-800"
              onClick={() => {
                onSelect(emoji);
                setOpen(false);
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
