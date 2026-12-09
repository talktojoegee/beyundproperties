'use client';

import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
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

export interface DatePickerProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  min?: string;
  max?: string;
  className?: string;
  label?: string;
  error?: string;
  ariaLabel?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function parseIsoDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplay(value: string) {
  const [year, month, day] = value.slice(0, 10).split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isWithinRange(iso: string, min?: string, max?: string) {
  if (min && iso < min) {
    return false;
  }
  if (max && iso > max) {
    return false;
  }
  return true;
}

function yearsInRange(min?: string, max?: string) {
  const now = new Date().getFullYear();
  const start = min ? Number(min.slice(0, 4)) : now - 120;
  const end = max ? Number(max.slice(0, 4)) : now + 20;
  const years: number[] = [];
  for (let year = end; year >= start; year -= 1) {
    years.push(year);
  }
  return years;
}

const headerSelectClass =
  'cursor-pointer rounded-lg border-0 bg-transparent py-1 pl-1.5 pr-1 text-center text-sm font-semibold text-slate-900 outline-none hover:bg-slate-100 focus:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:bg-slate-800';

export function DatePicker({
  value = '',
  onChange,
  placeholder = 'Select date',
  disabled = false,
  id,
  min,
  max,
  className,
  label,
  error,
  ariaLabel,
}: DatePickerProps) {
  const generatedId = useId();
  const pickerId = id ?? generatedId;
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedDate = value ? parseIsoDate(value) : null;
  const [viewMonth, setViewMonth] = useState(
    () => selectedDate ?? startOfMonth(new Date()),
  );

  const close = useCallback(() => setOpen(false), []);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 8;
    const menuHeight = 360;
    const width = Math.max(rect.width, 288);
    const left = Math.min(
      Math.max(viewportPadding, rect.left),
      Math.max(viewportPadding, window.innerWidth - width - viewportPadding),
    );
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const spaceAbove = rect.top - viewportPadding;
    const openUpward = spaceBelow < menuHeight && spaceAbove > spaceBelow;

    setMenuStyle({
      position: 'fixed',
      left,
      width,
      zIndex: 9999,
      maxHeight: Math.max(240, openUpward ? spaceAbove : spaceBelow),
      overflowY: 'auto',
      ...(openUpward
        ? { bottom: window.innerHeight - rect.top + viewportPadding }
        : { top: rect.bottom + viewportPadding }),
    });
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (selectedDate) {
      setViewMonth(startOfMonth(selectedDate));
    }
  }, [value]);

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

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [close, open]);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(viewMonth);
    const gridStart = new Date(monthStart);
    gridStart.setDate(gridStart.getDate() - gridStart.getDay());

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + index);
      const iso = toIsoDate(date);
      return {
        date,
        iso,
        inMonth: date.getMonth() === viewMonth.getMonth(),
        disabled: !isWithinRange(iso, min, max),
      };
    });
  }, [max, min, viewMonth]);

  const years = useMemo(() => yearsInRange(min, max), [max, min]);

  const menu =
    open && mounted
      ? createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="overflow-y-auto rounded-2xl border border-white/50 bg-white/90 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95"
          >
            <div className="mb-3 flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() =>
                  setViewMonth((current) => addMonths(current, -1))
                }
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="flex min-w-0 items-center justify-center">
                <select
                  aria-label="Month"
                  value={viewMonth.getMonth()}
                  onMouseDown={(event) => event.stopPropagation()}
                  onChange={(event) =>
                    setViewMonth(
                      new Date(
                        viewMonth.getFullYear(),
                        Number(event.target.value),
                        1,
                      ),
                    )
                  }
                  className={cn(headerSelectClass, 'max-w-[9.5rem]')}
                >
                  {MONTHS.map((month, index) => (
                    <option key={month} value={index}>
                      {month}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Year"
                  value={viewMonth.getFullYear()}
                  onMouseDown={(event) => event.stopPropagation()}
                  onChange={(event) =>
                    setViewMonth(
                      new Date(
                        Number(event.target.value),
                        viewMonth.getMonth(),
                        1,
                      ),
                    )
                  }
                  className={cn(headerSelectClass, 'w-[4.75rem]')}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setViewMonth((current) => addMonths(current, 1))}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-2 grid grid-cols-7 gap-1">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-1 text-center text-[11px] font-medium uppercase tracking-wide text-slate-400"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const isSelected = selectedDate
                  ? isSameDay(day.date, selectedDate)
                  : false;
                const isToday = isSameDay(day.date, new Date());

                return (
                  <button
                    key={day.iso}
                    type="button"
                    disabled={day.disabled}
                    onClick={() => {
                      onChange?.(day.iso);
                      close();
                    }}
                    className={cn(
                      'h-8 rounded-xl text-sm transition-colors',
                      !day.inMonth && 'text-slate-300 dark:text-slate-600',
                      day.inMonth && 'text-slate-700 dark:text-slate-200',
                      day.disabled && 'cursor-not-allowed opacity-40',
                      !day.disabled &&
                        !isSelected &&
                        'hover:bg-brand-500/10 hover:text-brand-700 dark:hover:text-brand-300',
                      isToday &&
                        !isSelected &&
                        'ring-1 ring-brand-500/30 ring-inset',
                      isSelected &&
                        'bg-brand-600 font-semibold text-white hover:bg-brand-600',
                    )}
                  >
                    {day.date.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  const today = toIsoDate(new Date());
                  if (isWithinRange(today, min, max)) {
                    onChange?.(today);
                    close();
                  }
                }}
                className="text-sm font-medium text-brand-600 hover:text-brand-700"
              >
                Today
              </button>
              {value ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.('');
                    close();
                  }}
                  className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>,
          overlayHost(triggerRef.current),
        )
      : null;

  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <label
          htmlFor={pickerId}
          className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
      ) : null}
      <div className="relative">
        <button
          ref={triggerRef}
          id={pickerId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={ariaLabel}
          onClick={() => setOpen((current) => !current)}
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-xl border border-white/60 bg-white/70 px-3 py-2 text-left text-sm shadow-sm backdrop-blur-sm transition-all duration-300',
            'hover:border-white/80 hover:bg-white/85 focus-visible:border-brand-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20',
            'disabled:cursor-not-allowed disabled:opacity-50',
            'dark:border-white/10 dark:bg-slate-900/50 dark:hover:bg-slate-900/70',
            error &&
              'border-rose-400 focus-visible:border-rose-500 focus-visible:ring-rose-500',
            !value && 'text-slate-400',
            value && 'text-slate-900 dark:text-slate-100',
          )}
        >
          <span className="truncate">
            {value ? formatDisplay(value) : placeholder}
          </span>
          <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
        </button>
        {menu}
      </div>
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}
