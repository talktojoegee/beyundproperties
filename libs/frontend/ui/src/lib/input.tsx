'use client';

import { forwardRef } from 'react';
import { resolveFieldPlaceholder } from './form-placeholders';
import { cn } from './utils';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  suffix?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      id,
      placeholder,
      type,
      suffix,
      readOnly,
      disabled,
      ...props
    },
    ref,
  ) => {
    const inputId = id ?? props.name;
    const autoPlaceholder = resolveFieldPlaceholder({
      placeholder,
      label,
      name: props.name,
      id: typeof inputId === 'string' ? inputId : undefined,
      type,
      readOnly,
      disabled,
    });

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            {label}
          </label>
        )}
        <div className="auth-input-wrap relative">
          <input
            ref={ref}
            id={inputId}
            type={type}
            placeholder={autoPlaceholder}
            className={cn(
              'block w-full rounded-xl border border-white/60 bg-white/70 px-3 py-2.5 text-sm text-slate-900 shadow-sm backdrop-blur-sm placeholder-slate-400 transition focus:border-brand-400/60 focus:bg-white/90 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900/70',
              error &&
                'border-rose-400 focus:border-rose-500 focus:ring-rose-500',
              suffix && 'pr-10',
              className,
            )}
            {...props}
          />
          {suffix && (
            <div className="auth-input-suffix absolute inset-y-0 right-0 flex items-center pr-3">
              {suffix}
            </div>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
      </div>
    );
  },
);
Input.displayName = 'Input';

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & {
    label?: string;
    error?: string;
  }
>(({ className, label, error, id, children, ...props }, ref) => {
  const selectId = id ?? props.name;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={cn(
          'block w-full rounded-xl border border-white/60 bg-white/70 px-3 py-2.5 text-sm text-slate-900 shadow-sm backdrop-blur-sm focus:border-brand-400/60 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-100',
          error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
});
Select.displayName = 'Select';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
    label?: string;
    error?: string;
  }
>(({ className, label, error, id, placeholder, ...props }, ref) => {
  const taId = id ?? props.name;
  const autoPlaceholder = resolveFieldPlaceholder({
    placeholder,
    label,
    name: props.name,
    id: typeof taId === 'string' ? taId : undefined,
  });

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={taId}
          className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={taId}
        rows={4}
        placeholder={autoPlaceholder}
        className={cn(
          'block w-full rounded-xl border border-white/60 bg-white/70 px-3 py-2.5 text-sm text-slate-900 shadow-sm backdrop-blur-sm placeholder-slate-400 transition focus:border-brand-400/60 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-100 dark:placeholder-slate-500',
          error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500',
          className,
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
});
Textarea.displayName = 'Textarea';
