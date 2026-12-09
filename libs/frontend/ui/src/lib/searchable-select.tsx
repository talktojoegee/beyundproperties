'use client';

import { Check, ChevronDown, Search } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { cn, overlayHost } from './utils';
import { resolveSelectPlaceholder } from './form-placeholders';

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
}

export interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  label?: string;
  className?: string;
  ariaLabel?: string;
  searchable?: boolean;
  appearance?: 'default' | 'desk';
}

export function SearchableSelect({
  options,
  value = '',
  onChange,
  placeholder,
  searchPlaceholder = 'Search...',
  emptyMessage = 'No results found',
  disabled = false,
  id,
  name,
  label,
  className,
  ariaLabel,
  searchable = true,
  appearance = 'default',
}: SearchableSelectProps) {
  const desk = appearance === 'desk';
  const generatedId = useId();
  const selectId = id ?? name ?? generatedId;
  const resolvedPlaceholder = resolveSelectPlaceholder({
    placeholder,
    name,
    id,
    label,
  });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [mounted, setMounted] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return options;
    }
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(normalized) ||
        option.description?.toLowerCase().includes(normalized),
    );
  }, [options, query]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
  }, []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 8;
    const maxHeight = 280;
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const spaceAbove = rect.top - viewportPadding;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availableHeight = Math.min(
      maxHeight,
      openUpward ? spaceAbove - viewportPadding : spaceBelow - viewportPadding,
    );

    setMenuStyle({
      position: 'fixed',
      left: rect.left,
      width: rect.width,
      zIndex: 9999,
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + viewportPadding }
        : { top: rect.bottom + viewportPadding }),
      maxHeight: Math.max(availableHeight, 160),
    });
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }

    updatePosition();

    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        close();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    if (searchable) searchRef.current?.focus();

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [close, open, searchable]);

  const menu =
    open && mounted
      ? createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className={cn(
              'flex flex-col overflow-hidden',
              desk
                ? 'rounded-2xl border border-line bg-paper shadow-soft'
                : 'rounded-2xl border border-white/50 bg-white/80 shadow-2xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/85',
            )}
          >
            {searchable ? (
              <div
                className={cn(
                  'border-b p-2',
                  desk ? 'border-line' : 'border-white/40 dark:border-white/5',
                )}
              >
                <div className="relative">
                  <Search
                    className={cn(
                      'pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2',
                      desk ? 'text-muted' : 'text-slate-400',
                    )}
                  />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={searchPlaceholder}
                    className={cn(
                      'h-10 w-full pl-9 pr-3 text-sm outline-none transition',
                      desk
                        ? 'rounded-full border border-line bg-cream text-ink placeholder:text-muted focus:border-orange-deep'
                        : 'rounded-xl border border-white/50 bg-white/60 text-slate-900 placeholder:text-slate-400 backdrop-blur-sm focus:border-brand-400/60 focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-slate-950/50 dark:text-slate-100',
                    )}
                  />
                </div>
              </div>
            ) : null}
            <ul
              role="listbox"
              className="min-h-0 flex-1 overflow-y-auto p-1"
              aria-labelledby={selectId}
            >
              {filtered.length === 0 ? (
                <li
                  className={cn(
                    'px-3 py-6 text-center text-sm',
                    desk ? 'text-muted' : 'text-slate-500',
                  )}
                >
                  {emptyMessage}
                </li>
              ) : (
                filtered.map((option) => {
                  const isSelected = option.value === value;
                  return (
                    <li key={option.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChange?.(option.value);
                          close();
                        }}
                        className={cn(
                          'flex w-full cursor-pointer items-start justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-all duration-200',
                          desk
                            ? isSelected
                              ? 'bg-orange-soft text-orange-deep'
                              : 'text-ink hover:bg-cream'
                            : isSelected
                              ? 'bg-brand-500/10 text-brand-700 shadow-sm dark:bg-brand-500/15 dark:text-brand-300'
                              : 'text-slate-700 hover:bg-white/60 dark:text-slate-200 dark:hover:bg-white/5',
                        )}
                      >
                        <span>
                          <span className="block font-medium">
                            {option.label}
                          </span>
                          {option.description && (
                            <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                              {option.description}
                            </span>
                          )}
                        </span>
                        {isSelected && (
                          <Check
                            className={cn(
                              'mt-0.5 h-4 w-4 shrink-0',
                              desk ? 'text-orange' : 'text-brand-600',
                            )}
                          />
                        )}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          overlayHost(triggerRef.current),
        )
      : null;

  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <label
          htmlFor={selectId}
          className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <button
          ref={triggerRef}
          id={selectId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={ariaLabel}
          onClick={() => setOpen((current) => !current)}
          className={cn(
            'flex w-full cursor-pointer items-center justify-between text-left transition-all duration-200',
            desk
              ? cn(
                  'h-12 rounded-full border border-line bg-paper px-4 text-base text-ink',
                  'hover:border-orange/30 focus-visible:border-orange-deep focus-visible:outline-none',
                  !selected && 'text-muted',
                )
              : cn(
                  'h-10 rounded-xl border border-white/60 bg-white/70 px-3 py-2 text-sm text-slate-900 shadow-sm backdrop-blur-sm',
                  'hover:border-white/80 hover:bg-white/85 focus-visible:border-brand-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20',
                  'dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-100 dark:hover:bg-slate-900/70',
                  !selected && 'text-slate-400',
                ),
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          <span className="truncate">
            {selected?.label ?? resolvedPlaceholder}
          </span>
          <ChevronDown
            className={cn(
              'size-4 shrink-0 transition-transform',
              desk ? 'text-muted' : 'text-slate-400',
              open && 'rotate-180',
            )}
          />
        </button>
        {menu}
      </div>
    </div>
  );
}
