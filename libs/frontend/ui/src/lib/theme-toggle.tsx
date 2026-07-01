'use client';

import { Moon, Sun } from 'lucide-react';
import { cn } from './utils';
import { useTheme } from './theme-context';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        'flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border transition-all duration-300',
        'border-white/50 bg-white/60 text-slate-600 shadow-sm backdrop-blur-sm hover:bg-white/80 hover:shadow-md',
        'dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800/80',
        className,
      )}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      }
    >
      {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
