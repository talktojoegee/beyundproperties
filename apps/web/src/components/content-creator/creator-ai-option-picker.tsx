'use client';

import { Input, cn } from '@saas/ui';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

type BaseProps = {
  label: string;
  options: readonly string[];
  helperText?: string;
  className?: string;
};

type MultiProps = BaseProps & {
  mode?: 'multi';
  selected: string[];
  onChange: (values: string[]) => void;
  maxSelections?: number;
};

type SingleProps = BaseProps & {
  mode: 'single';
  selected: string;
  onChange: (value: string) => void;
};

export type CreatorAiOptionPickerProps = MultiProps | SingleProps;

export function CreatorAiOptionPicker(props: CreatorAiOptionPickerProps) {
  const { label, options, helperText, className } = props;
  const isSingle = props.mode === 'single';
  const [query, setQuery] = useState('');
  const [customValue, setCustomValue] = useState('');

  const selectedSet = useMemo(() => {
    if (isSingle) {
      return new Set(props.selected ? [props.selected] : []);
    }
    return new Set(props.selected);
  }, [isSingle, props]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...options];
    return options.filter((option) => option.toLowerCase().includes(q));
  }, [options, query]);

  const toggle = (option: string) => {
    if (isSingle) {
      props.onChange(props.selected === option ? '' : option);
      return;
    }

    const max = props.maxSelections;
    if (selectedSet.has(option)) {
      props.onChange(props.selected.filter((item) => item !== option));
      return;
    }
    if (max && props.selected.length >= max) {
      return;
    }
    props.onChange([...props.selected, option]);
  };

  const addCustom = () => {
    const value = customValue.trim();
    if (!value) return;
    if (isSingle) {
      props.onChange(value);
      setCustomValue('');
      return;
    }
    if (props.selected.includes(value)) {
      setCustomValue('');
      return;
    }
    if (props.maxSelections && props.selected.length >= props.maxSelections) {
      return;
    }
    props.onChange([...props.selected, value]);
    setCustomValue('');
  };

  const remove = (value: string) => {
    if (isSingle) {
      props.onChange('');
      return;
    }
    props.onChange(props.selected.filter((item) => item !== value));
  };

  const selectedList = isSingle
    ? props.selected
      ? [props.selected]
      : []
    : props.selected;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </p>
        {!isSingle && props.maxSelections ? (
          <span className="text-xs text-slate-400">
            {props.selected.length}/{props.maxSelections}
          </span>
        ) : null}
      </div>

      {selectedList.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedList.map((value) => (
            <span
              key={value}
              className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800 dark:bg-brand-950/40 dark:text-brand-200"
            >
              {value}
              <button
                type="button"
                onClick={() => remove(value)}
                className="rounded-full p-0.5 hover:bg-brand-100 dark:hover:bg-brand-900/50"
                aria-label={`Remove ${value}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search options…"
          className="pl-9"
        />
      </div>

      <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-800">
        <div className="flex flex-wrap gap-1.5">
          {filtered.map((option) => {
            const active = selectedSet.has(option);
            const disabled =
              !isSingle &&
              !active &&
              Boolean(
                props.maxSelections &&
                  props.selected.length >= props.maxSelections,
              );

            return (
              <button
                key={option}
                type="button"
                disabled={disabled}
                onClick={() => toggle(option)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-left text-xs transition-colors',
                  active
                    ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-200'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300 disabled:opacity-40 dark:border-slate-700 dark:text-slate-400',
                )}
              >
                {option}
              </button>
            );
          })}
          {filtered.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-400">
              No matches. Add a custom value below.
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex gap-2">
        <Input
          value={customValue}
          onChange={(event) => setCustomValue(event.target.value)}
          placeholder="Custom value…"
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              addCustom();
            }
          }}
        />
        <button
          type="button"
          onClick={addCustom}
          className="shrink-0 rounded-xl border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
        >
          Add
        </button>
      </div>

      {helperText ? (
        <p className="text-xs text-slate-500">{helperText}</p>
      ) : null}
    </div>
  );
}
