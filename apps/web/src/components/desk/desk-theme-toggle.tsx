'use client';

import { cn } from '@saas/ui';
import { Moon, Sun } from 'lucide-react';
import { useEffect } from 'react';
import { useDeskTheme } from './desk-theme';

export function DeskThemeToggle({ className }: { className?: string }) {
  const mode = useDeskTheme((state) => state.mode);
  const hydrated = useDeskTheme((state) => state.hydrated);
  const hydrate = useDeskTheme((state) => state.hydrate);
  const toggle = useDeskTheme((state) => state.toggle);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const dark = hydrated && mode === 'dark';

  return (
    <button
      type="button"
      className={cn(
        'tap grid size-11 place-items-center rounded-full text-ink-soft hover:text-ink',
        className,
      )}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggle}
    >
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}
