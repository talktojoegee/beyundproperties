'use client';

import { cn } from './utils';
import { resolveFieldPlaceholder } from './form-placeholders';
import {
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  Underline,
} from 'lucide-react';
import {
  forwardRef,
  type ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';

export interface RichTextEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  label?: string;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  toolbarEnd?: ReactNode;
}

function normalizeHtml(html: string) {
  const trimmed = html.trim();
  if (!trimmed || trimmed === '<br>' || trimmed === '<div><br></div>') {
    return '';
  }
  return trimmed;
}

export const RichTextEditor = forwardRef<HTMLDivElement, RichTextEditorProps>(
  (
    {
      value = '',
      onChange,
      label,
      error,
      disabled = false,
      placeholder,
      className,
      toolbarEnd,
    },
    ref,
  ) => {
    const editorRef = useRef<HTMLDivElement>(null);
    const resolvedPlaceholder = resolveFieldPlaceholder({
      placeholder,
      label,
      name: 'description',
    });

    useImperativeHandle(ref, () => editorRef.current as HTMLDivElement);

    useEffect(() => {
      const editor = editorRef.current;
      if (!editor || editor.innerHTML === value) {
        return;
      }
      editor.innerHTML = value || '';
    }, [value]);

    const emitChange = useCallback(() => {
      const editor = editorRef.current;
      if (!editor) {
        return;
      }
      onChange?.(normalizeHtml(editor.innerHTML));
    }, [onChange]);

    const runCommand = useCallback(
      (command: string, commandValue?: string) => {
        if (disabled) {
          return;
        }
        editorRef.current?.focus();
        document.execCommand(command, false, commandValue);
        emitChange();
      },
      [disabled, emitChange],
    );

    const handleLink = useCallback(() => {
      if (disabled) {
        return;
      }
      const url = window.prompt('Enter URL');
      if (!url?.trim()) {
        return;
      }
      runCommand('createLink', url.trim());
    }, [disabled, runCommand]);

    return (
      <div className={cn('space-y-1.5', className)}>
        {label && (
          <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {label}
          </label>
        )}

        <div
          className={cn(
            'overflow-hidden rounded-xl border border-white/60 bg-white/70 shadow-sm backdrop-blur-sm transition dark:border-white/10 dark:bg-white/5',
            error && 'border-rose-400 dark:border-rose-500',
            disabled && 'opacity-60',
          )}
        >
          <div className="flex flex-wrap items-center gap-1 border-b border-white/50 px-2 py-1.5 dark:border-white/10">
            <ToolbarButton
              label="Bold"
              disabled={disabled}
              onClick={() => runCommand('bold')}
            >
              <Bold className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Italic"
              disabled={disabled}
              onClick={() => runCommand('italic')}
            >
              <Italic className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Underline"
              disabled={disabled}
              onClick={() => runCommand('underline')}
            >
              <Underline className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Bullet list"
              disabled={disabled}
              onClick={() => runCommand('insertUnorderedList')}
            >
              <List className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Numbered list"
              disabled={disabled}
              onClick={() => runCommand('insertOrderedList')}
            >
              <ListOrdered className="h-4 w-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Link"
              disabled={disabled}
              onClick={handleLink}
            >
              <Link2 className="h-4 w-4" />
            </ToolbarButton>
            {toolbarEnd ? (
              <div className="ml-auto flex items-center pl-1">{toolbarEnd}</div>
            ) : null}
          </div>

          <div
            ref={editorRef}
            contentEditable={!disabled}
            suppressContentEditableWarning
            onInput={emitChange}
            onBlur={emitChange}
            data-placeholder={resolvedPlaceholder}
            className={cn(
              'rich-text-editor min-h-[140px] px-3 py-2.5 text-sm leading-relaxed text-slate-700 outline-none dark:text-slate-200',
              'empty:before:pointer-events-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)]',
              '[&_a]:text-brand-600 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5',
            )}
          />
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}
      </div>
    );
  },
);

RichTextEditor.displayName = 'RichTextEditor';

function ToolbarButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition hover:bg-white/80 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-brand-300"
    >
      {children}
    </button>
  );
}
