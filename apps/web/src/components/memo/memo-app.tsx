'use client';

import { ApiError } from '@saas/api-client';
import {
  useAcknowledgeOfficeMemo,
  useArchiveOfficeMemo,
  useCreateOfficeMemo,
  useMemoDirectory,
  useMemoFolderCounts,
  useOfficeMemo,
  useOfficeMemos,
  usePublishOfficeMemo,
  useUpdateOfficeMemo,
} from '@saas/hooks';
import type {
  OfficeMemoAudience,
  OfficeMemoDetailDto,
  OfficeMemoFolder,
  OfficeMemoKind,
  OfficeMemoListItemDto,
  OfficeMemoPriority,
} from '@saas/types';
import { Button, Input, RichTextContent, RichTextEditor, cn } from '@saas/ui';
import {
  Archive,
  AlertTriangle,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  FilePlus2,
  FileText,
  Gavel,
  Inbox,
  Loader2,
  Lock,
  Megaphone,
  PenLine,
  ScrollText,
  Search,
  Send,
  ShieldAlert,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FormEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

const KIND_LABEL: Record<OfficeMemoKind, string> = {
  memo: 'Memo',
  circular: 'Circular',
  notice: 'Notice',
  directive: 'Directive',
};

const PRIORITY_LABEL: Record<OfficeMemoPriority, string> = {
  normal: 'Normal',
  urgent: 'Urgent',
  confidential: 'Confidential',
};

const AUDIENCE_LABEL: Record<OfficeMemoAudience, string> = {
  all_staff: 'All staff',
  departments: 'Departments',
  members: 'Named recipients',
};

type MemoSelectOption<T extends string> = {
  value: T;
  label: string;
  description: string;
  icon: LucideIcon;
  accent?: 'slate' | 'rose' | 'amber';
};

const KIND_OPTIONS: MemoSelectOption<OfficeMemoKind>[] = [
  {
    value: 'memo',
    label: 'Memo',
    description: 'Standard internal correspondence',
    icon: FileText,
  },
  {
    value: 'circular',
    label: 'Circular',
    description: 'Organisation-wide announcement',
    icon: Megaphone,
  },
  {
    value: 'notice',
    label: 'Notice',
    description: 'Informational staff notice',
    icon: Bell,
  },
  {
    value: 'directive',
    label: 'Directive',
    description: 'Instruction requiring action',
    icon: Gavel,
  },
];

const PRIORITY_OPTIONS: MemoSelectOption<OfficeMemoPriority>[] = [
  {
    value: 'normal',
    label: 'Normal',
    description: 'Routine circulation',
    icon: CircleDot,
    accent: 'slate',
  },
  {
    value: 'urgent',
    label: 'Urgent',
    description: 'Needs prompt attention',
    icon: AlertTriangle,
    accent: 'rose',
  },
  {
    value: 'confidential',
    label: 'Confidential',
    description: 'Restricted distribution',
    icon: Lock,
    accent: 'amber',
  },
];

const AUDIENCE_OPTIONS: MemoSelectOption<OfficeMemoAudience>[] = [
  {
    value: 'all_staff',
    label: 'All staff',
    description: 'Everyone in the workspace',
    icon: Users,
  },
  {
    value: 'departments',
    label: 'Departments',
    description: 'Selected departments only',
    icon: Building2,
  },
  {
    value: 'members',
    label: 'Named recipients',
    description: 'Specific people only',
    icon: UserRound,
  },
];

function MemoChoiceSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: MemoSelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selected =
    options.find((option) => option.value === value) ?? options[0]!;
  const SelectedIcon = selected.icon;

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const padding = 8;
    const maxHeight = 320;
    const spaceBelow = window.innerHeight - rect.bottom - padding;
    const spaceAbove = rect.top - padding;
    const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;
    const height = Math.min(
      maxHeight,
      Math.max(160, openUp ? spaceAbove - padding : spaceBelow - padding),
    );
    setMenuStyle({
      position: 'fixed',
      left: rect.left,
      width: Math.max(rect.width, 260),
      zIndex: 9999,
      maxHeight: height,
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    function onResize() {
      setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const accentRing =
    selected.accent === 'rose'
      ? 'ring-rose-200/80 dark:ring-rose-500/30'
      : selected.accent === 'amber'
        ? 'ring-amber-200/80 dark:ring-amber-500/30'
        : 'ring-slate-200/80 dark:ring-white/10';

  const iconTone =
    selected.accent === 'rose'
      ? 'bg-rose-600 text-white shadow-rose-600/25'
      : selected.accent === 'amber'
        ? 'bg-amber-700 text-amber-50 shadow-amber-700/20'
        : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900';

  return (
    <div className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'group flex h-[3.25rem] w-full items-center gap-3 rounded-2xl border bg-gradient-to-b from-white to-slate-50/90 px-2.5 text-left shadow-sm outline-none transition duration-200',
          'hover:-translate-y-0.5 hover:shadow-md dark:from-slate-900 dark:to-slate-950',
          open
            ? 'border-brand-300 ring-4 ring-brand-500/10 dark:border-brand-500/40'
            : cn(
                'border-slate-200/90 dark:border-white/10',
                accentRing,
                'ring-1',
              ),
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-sm transition',
            iconTone,
          )}
        >
          <SelectedIcon className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
            {selected.label}
          </span>
          <span className="block truncate text-[11px] text-slate-400">
            {selected.description}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-slate-400 transition duration-200',
            open && 'rotate-180 text-brand-600',
          )}
        />
      </button>

      {mounted && open
        ? createPortal(
            <div
              ref={menuRef}
              id={listId}
              role="listbox"
              style={menuStyle}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.55)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/95"
            >
              <div className="max-h-full overflow-y-auto p-1.5">
                {options.map((option) => {
                  const Icon = option.icon;
                  const active = option.value === value;
                  const optionIconTone =
                    option.accent === 'rose'
                      ? active
                        ? 'bg-rose-600 text-white'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      : option.accent === 'amber'
                        ? active
                          ? 'bg-amber-700 text-amber-50'
                          : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                        : active
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition',
                        active
                          ? 'bg-brand-50/90 dark:bg-brand-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900',
                      )}
                      onClick={() => {
                        onChange(option.value);
                        setOpen(false);
                      }}
                    >
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                          optionIconTone,
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900 dark:text-slate-50">
                          {option.label}
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          {option.description}
                        </span>
                      </span>
                      {active ? (
                        <Check className="h-4 w-4 shrink-0 text-brand-600" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function formatWhen(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatShortDate(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
  });
}

function hasBodyContent(html: string) {
  return (
    html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim().length > 0
  );
}

function priorityTone(priority: OfficeMemoPriority) {
  if (priority === 'urgent') {
    return {
      chip: 'bg-rose-600 text-white shadow-rose-600/25',
      bar: 'bg-rose-500',
      glow: 'from-rose-500/15 via-transparent to-transparent',
    };
  }
  if (priority === 'confidential') {
    return {
      chip: 'bg-amber-700 text-amber-50 shadow-amber-700/20',
      bar: 'bg-amber-600',
      glow: 'from-amber-500/15 via-transparent to-transparent',
    };
  }
  return {
    chip: 'bg-slate-800 text-slate-50 dark:bg-slate-200 dark:text-slate-900',
    bar: 'bg-brand-600',
    glow: 'from-brand-500/12 via-transparent to-transparent',
  };
}

type ComposeState = {
  kind: OfficeMemoKind;
  priority: OfficeMemoPriority;
  audience: OfficeMemoAudience;
  subject: string;
  body: string;
  requiresAcknowledgement: boolean;
  departmentIds: string[];
  memberMembershipIds: string[];
};

const emptyCompose = (): ComposeState => ({
  kind: 'memo',
  priority: 'normal',
  audience: 'all_staff',
  subject: '',
  body: '',
  requiresAcknowledgement: true,
  departmentIds: [],
  memberMembershipIds: [],
});

export function MemoApp() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get('id');
  const composing = searchParams.get('compose') === '1';

  const [folder, setFolder] = useState<OfficeMemoFolder>('inbox');
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [compose, setCompose] = useState<ComposeState>(emptyCompose);

  const { data: counts } = useMemoFolderCounts();
  const { data: directory } = useMemoDirectory();
  const { data: items = [], isLoading: listLoading } = useOfficeMemos(
    folder,
    query,
  );
  const { data: detail, isLoading: detailLoading } = useOfficeMemo(
    composing ? null : selectedId,
  );

  const createMemo = useCreateOfficeMemo();
  const updateMemo = useUpdateOfficeMemo(selectedId ?? '');
  const publishMemo = usePublishOfficeMemo();
  const acknowledgeMemo = useAcknowledgeOfficeMemo();
  const archiveMemo = useArchiveOfficeMemo();

  useEffect(() => {
    if (detail?.canEdit) {
      setCompose({
        kind: detail.kind,
        priority: detail.priority,
        audience: detail.audience,
        subject: detail.subject,
        body: detail.body,
        requiresAcknowledgement: detail.requiresAcknowledgement,
        departmentIds: detail.departments.map((row) => row.id),
        memberMembershipIds: [],
      });
    }
  }, [detail?.id, detail?.canEdit]);

  function selectMemo(id: string) {
    setError(null);
    router.replace(`/dashboard/memo?id=${id}`);
  }

  function openCompose(fresh = true) {
    setError(null);
    if (fresh) setCompose(emptyCompose());
    router.replace('/dashboard/memo?compose=1');
  }

  async function saveMemo(publish: boolean) {
    setError(null);
    try {
      const payload = { ...compose, publish };
      if (detail?.canEdit && selectedId) {
        const saved = await updateMemo.mutateAsync(payload);
        router.replace(`/dashboard/memo?id=${saved.id}`);
      } else {
        const saved = await createMemo.mutateAsync(payload);
        router.replace(`/dashboard/memo?id=${saved.id}`);
      }
      setFolder(publish ? 'sent' : 'drafts');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save memo');
    }
  }

  async function handlePublishExisting() {
    if (!selectedId) return;
    setError(null);
    try {
      await publishMemo.mutateAsync(selectedId);
      setFolder('sent');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Publish failed');
    }
  }

  async function handleAcknowledge() {
    if (!selectedId) return;
    setError(null);
    try {
      await acknowledgeMemo.mutateAsync(selectedId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Acknowledge failed');
    }
  }

  async function handleArchive() {
    if (!selectedId) return;
    setError(null);
    try {
      await archiveMemo.mutateAsync(selectedId);
      setFolder('sent');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Archive failed');
    }
  }

  const folders: Array<{
    id: OfficeMemoFolder;
    label: string;
    icon: typeof Inbox;
    count?: number;
    badge?: number;
  }> = [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: Inbox,
      count: counts?.inbox,
      badge: counts?.inboxUnread,
    },
    { id: 'sent', label: 'Sent', icon: Send, count: counts?.sent },
    { id: 'drafts', label: 'Drafts', icon: PenLine, count: counts?.drafts },
  ];

  const busy =
    createMemo.isPending ||
    updateMemo.isPending ||
    publishMemo.isPending ||
    acknowledgeMemo.isPending ||
    archiveMemo.isPending;

  const showCompose = composing || Boolean(detail?.canEdit);

  return (
    <div className="relative flex h-[calc(100vh-8.5rem)] min-h-[36rem] flex-col gap-5">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-6 h-40 bg-[radial-gradient(ellipse_at_top,_rgba(185,28,28,0.12),_transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(248,113,113,0.12),_transparent_55%)]"
      />

      <header className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand-200/70 bg-white/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700 shadow-sm backdrop-blur dark:border-brand-500/20 dark:bg-brand-950/40 dark:text-brand-200">
            <ScrollText className="h-3.5 w-3.5" />
            Internal correspondence
          </div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl">
            Memo
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Formal internal memos, circulars, notices, and directives — with
            reference numbers, distribution, and acknowledgement.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => openCompose(true)}
          disabled={busy}
          className="h-11 rounded-full px-5 shadow-lg shadow-brand-600/20"
        >
          <FilePlus2 className="mr-2 h-4 w-4" />
          New memo
        </Button>
      </header>

      {error ? (
        <p className="relative rounded-2xl border border-rose-200/80 bg-rose-50/90 px-4 py-3 text-sm text-rose-700 shadow-sm dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      <div className="relative grid min-h-0 flex-1 overflow-hidden rounded-[1.75rem] border border-white/60 bg-white/55 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.45)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/55 lg:grid-cols-[15rem_minmax(17rem,22rem)_minmax(0,1fr)]">
        <aside className="relative flex flex-col border-b border-slate-200/70 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-4 text-slate-100 dark:border-white/10 lg:border-b-0 lg:border-r">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(248,113,113,0.18),transparent_45%)]"
          />
          <p className="relative mb-3 px-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            Folders
          </p>
          <div className="relative space-y-1.5">
            {folders.map((item) => {
              const Icon = item.icon;
              const active = folder === item.id && !showCompose;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    'group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm transition duration-200',
                    active
                      ? 'bg-white text-slate-900 shadow-lg shadow-black/20'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white',
                  )}
                  onClick={() => {
                    setFolder(item.id);
                    router.replace('/dashboard/memo');
                  }}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-xl transition',
                      active
                        ? 'bg-brand-600 text-white'
                        : 'bg-white/10 text-slate-300 group-hover:bg-white/15',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1 font-medium">{item.label}</span>
                  {item.badge ? (
                    <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  ) : (
                    <span
                      className={cn(
                        'text-[11px] tabular-nums',
                        active ? 'text-slate-400' : 'text-slate-500',
                      )}
                    >
                      {item.count ?? 0}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative mt-auto hidden rounded-2xl border border-white/10 bg-white/5 p-3 lg:block">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Desk tip
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Publish once. Recipients get notified, and acknowledgements stay
              on the record.
            </p>
          </div>
        </aside>

        <section className="flex min-h-0 flex-col border-b border-slate-200/70 bg-slate-50/80 dark:border-white/10 dark:bg-slate-900/40 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-200/70 p-4 dark:border-white/10">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search subject or reference"
                className="h-11 rounded-2xl border-slate-200/80 bg-white pl-10 shadow-sm dark:border-white/10 dark:bg-slate-950/70"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {listLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
              </div>
            ) : items.length === 0 ? (
              <div className="flex h-full min-h-[12rem] flex-col items-center justify-center px-4 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-900 dark:ring-white/10">
                  <Inbox className="h-5 w-5 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  No memos in {folder}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Issued documents will appear here.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {items.map((item) => (
                  <MemoListRow
                    key={item.id}
                    item={item}
                    active={!showCompose && selectedId === item.id}
                    onSelect={() => selectMemo(item.id)}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="relative min-h-0 overflow-y-auto bg-[linear-gradient(180deg,rgba(248,250,252,0.9)_0%,rgba(255,255,255,0.55)_40%,rgba(248,250,252,0.9)_100%)] p-4 dark:bg-[linear-gradient(180deg,rgba(2,6,23,0.65)_0%,rgba(15,23,42,0.35)_50%,rgba(2,6,23,0.7)_100%)] sm:p-6 lg:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(rgba(15,23,42,0.06)_1px,transparent_1px)] [background-size:18px_18px] dark:opacity-20"
          />
          <div className="relative">
            {showCompose ? (
              <ComposePanel
                compose={compose}
                setCompose={setCompose}
                departments={directory?.departments ?? []}
                members={directory?.members ?? []}
                busy={busy}
                editingReference={detail?.canEdit ? detail.referenceNo : null}
                onSaveDraft={() => void saveMemo(false)}
                onPublish={() => void saveMemo(true)}
              />
            ) : detailLoading && selectedId ? (
              <div className="flex justify-center py-24">
                <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
              </div>
            ) : detail ? (
              <DetailPanel
                memo={detail}
                busy={busy}
                onAcknowledge={() => void handleAcknowledge()}
                onPublish={() => void handlePublishExisting()}
                onArchive={() => void handleArchive()}
                onEditDraft={() => {
                  setCompose({
                    kind: detail.kind,
                    priority: detail.priority,
                    audience: detail.audience,
                    subject: detail.subject,
                    body: detail.body,
                    requiresAcknowledgement: detail.requiresAcknowledgement,
                    departmentIds: detail.departments.map((row) => row.id),
                    memberMembershipIds: [],
                  });
                  router.replace(`/dashboard/memo?id=${detail.id}&compose=1`);
                }}
              />
            ) : (
              <EmptyStage onCompose={() => openCompose(true)} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function EmptyStage({ onCompose }: { onCompose: () => void }) {
  return (
    <div className="mx-auto flex min-h-[28rem] max-w-lg flex-col items-center justify-center text-center">
      <div className="relative mb-6">
        <div className="absolute inset-0 scale-150 rounded-full bg-brand-500/10 blur-2xl" />
        <div className="relative flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-white/80 bg-white shadow-xl shadow-slate-900/10 dark:border-white/10 dark:bg-slate-900">
          <ScrollText className="h-8 w-8 text-brand-600" />
        </div>
      </div>
      <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-slate-50">
        Your correspondence desk
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        Select a memo from the list, or issue a new circular with a formal
        reference and acknowledgement trail.
      </p>
      <Button
        type="button"
        className="mt-6 rounded-full px-5"
        onClick={onCompose}
      >
        <FilePlus2 className="mr-2 h-4 w-4" />
        Compose memo
      </Button>
    </div>
  );
}

function MemoListRow({
  item,
  active,
  onSelect,
}: {
  item: OfficeMemoListItemDto;
  active: boolean;
  onSelect: () => void;
}) {
  const tone = priorityTone(item.priority);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group relative w-full overflow-hidden rounded-2xl border px-3.5 py-3 text-left transition duration-200',
        active
          ? 'border-brand-200 bg-white shadow-md shadow-brand-600/10 dark:border-brand-500/30 dark:bg-slate-950'
          : 'border-transparent bg-white/70 hover:-translate-y-0.5 hover:border-slate-200/80 hover:bg-white hover:shadow-sm dark:bg-slate-950/40 dark:hover:border-white/10 dark:hover:bg-slate-950/70',
      )}
    >
      <span
        aria-hidden
        className={cn('absolute inset-y-3 left-0 w-1 rounded-full', tone.bar)}
      />
      <div className="flex items-start justify-between gap-2 pl-2">
        <div className="min-w-0">
          <p
            className={cn(
              'truncate text-sm text-slate-900 dark:text-slate-50',
              item.unread ? 'font-semibold' : 'font-medium',
            )}
          >
            {item.subject}
          </p>
          <p className="mt-0.5 truncate font-mono text-[10px] tracking-wide text-slate-400">
            {item.referenceNo}
          </p>
        </div>
        {item.unread ? (
          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600 shadow-[0_0_0_3px_rgba(185,28,28,0.15)]" />
        ) : null}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-2">
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {KIND_LABEL[item.kind]}
        </span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm',
            tone.chip,
          )}
        >
          {PRIORITY_LABEL[item.priority]}
        </span>
        <span className="ml-auto text-[10px] text-slate-400">
          {formatShortDate(item.publishedAt ?? item.updatedAt)}
        </span>
      </div>
    </button>
  );
}

function ComposePanel({
  compose,
  setCompose,
  departments,
  members,
  busy,
  editingReference,
  onSaveDraft,
  onPublish,
}: {
  compose: ComposeState;
  setCompose: (
    value: ComposeState | ((prev: ComposeState) => ComposeState),
  ) => void;
  departments: Array<{ id: string; name: string }>;
  members: Array<{ membershipId: string; displayName: string; email: string }>;
  busy: boolean;
  editingReference: string | null;
  onSaveDraft: () => void;
  onPublish: () => void;
}) {
  const canSubmit =
    compose.subject.trim().length >= 3 && hasBodyContent(compose.body);
  const tone = priorityTone(compose.priority);

  function toggleId(key: 'departmentIds' | 'memberMembershipIds', id: string) {
    setCompose((prev) => {
      const set = new Set(prev[key]);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...prev, [key]: [...set] };
    });
  }

  return (
    <form
      className="mx-auto max-w-3xl"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onPublish();
      }}
    >
      <div
        className={cn(
          'overflow-hidden rounded-[1.75rem] border border-white/80 bg-white shadow-[0_30px_80px_-40px_rgba(15,23,42,0.55)] dark:border-white/10 dark:bg-slate-950',
          'bg-[linear-gradient(180deg,#fff_0%,#fff_70%,#f8fafc_100%)] dark:bg-[linear-gradient(180deg,#020617_0%,#0f172a_100%)]',
        )}
      >
        <div
          className={cn(
            'relative border-b border-slate-200/70 px-5 py-5 dark:border-white/10 sm:px-8',
            'bg-gradient-to-br',
            tone.glow,
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                {editingReference ? 'Continue draft' : 'Compose'}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                {editingReference ?? 'New internal memo'}
              </h2>
              {editingReference ? (
                <p className="mt-1 font-mono text-xs text-slate-400">
                  {editingReference}
                </p>
              ) : (
                <p className="mt-1 text-sm text-slate-500">
                  Reference assigned on save
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={busy || !canSubmit}
                onClick={onSaveDraft}
                className="rounded-full"
              >
                Save draft
              </Button>
              <Button
                type="submit"
                disabled={busy || !canSubmit}
                className="rounded-full shadow-lg shadow-brand-600/20"
              >
                {busy ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Publish
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-6 px-5 py-6 sm:px-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <MemoChoiceSelect
              label="Type"
              value={compose.kind}
              options={KIND_OPTIONS}
              disabled={busy}
              onChange={(kind) => setCompose((prev) => ({ ...prev, kind }))}
            />
            <MemoChoiceSelect
              label="Priority"
              value={compose.priority}
              options={PRIORITY_OPTIONS}
              disabled={busy}
              onChange={(priority) =>
                setCompose((prev) => ({ ...prev, priority }))
              }
            />
            <MemoChoiceSelect
              label="Distribution"
              value={compose.audience}
              options={AUDIENCE_OPTIONS}
              disabled={busy}
              onChange={(audience) =>
                setCompose((prev) => ({ ...prev, audience }))
              }
            />
          </div>

          {compose.audience === 'departments' ? (
            <DistributionPicker
              title="Departments"
              empty="No active departments. Add departments in HR first."
            >
              {departments.map((dept) => (
                <label
                  key={dept.id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <input
                    type="checkbox"
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    checked={compose.departmentIds.includes(dept.id)}
                    onChange={() => toggleId('departmentIds', dept.id)}
                  />
                  {dept.name}
                </label>
              ))}
            </DistributionPicker>
          ) : null}

          {compose.audience === 'members' ? (
            <DistributionPicker title="Recipients" empty="No staff found.">
              {members.map((member) => (
                <label
                  key={member.membershipId}
                  className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <input
                    type="checkbox"
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    checked={compose.memberMembershipIds.includes(
                      member.membershipId,
                    )}
                    onChange={() =>
                      toggleId('memberMembershipIds', member.membershipId)
                    }
                  />
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {member.displayName}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-400">
                      {member.email}
                    </span>
                  </span>
                </label>
              ))}
            </DistributionPicker>
          ) : null}

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Subject
            </span>
            <Input
              value={compose.subject}
              onChange={(event) =>
                setCompose((prev) => ({ ...prev, subject: event.target.value }))
              }
              placeholder="e.g. Mid-year performance review schedule"
              maxLength={300}
              className="h-12 rounded-2xl border-slate-200/90 bg-slate-50/80 text-base focus:bg-white dark:border-white/10 dark:bg-slate-900"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Body
            </span>
            <RichTextEditor
              value={compose.body}
              onChange={(value) =>
                setCompose((prev) => ({ ...prev, body: value }))
              }
              placeholder="Write the memo body. Use formatting for clarity — headings, lists, and emphasis."
              className="[&_.rich-text-editor]:min-h-[280px] [&_.rich-text-editor]:px-4 [&_.rich-text-editor]:py-4 [&_.rich-text-editor]:text-[15px] [&_.rich-text-editor]:leading-7 [&_div]:rounded-2xl"
              disabled={busy}
            />
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-sm text-slate-600 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-300">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={compose.requiresAcknowledgement}
              onChange={(event) =>
                setCompose((prev) => ({
                  ...prev,
                  requiresAcknowledgement: event.target.checked,
                }))
              }
            />
            <span>
              <span className="block font-medium text-slate-800 dark:text-slate-100">
                Require acknowledgement
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                Recipients must confirm they have read this directive.
              </span>
            </span>
          </label>
        </div>
      </div>
    </form>
  );
}

function DistributionPicker({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: ReactNode;
}) {
  const childArray = Array.isArray(children) ? children : [children];
  const hasItems = childArray.some(Boolean);
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Users className="h-3.5 w-3.5 text-slate-400" />
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          {title}
        </p>
      </div>
      <div className="max-h-48 space-y-0.5 overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-inner dark:border-white/10 dark:bg-slate-950">
        {!hasItems ? (
          <p className="px-3 py-4 text-xs text-slate-400">{empty}</p>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function DetailPanel({
  memo,
  busy,
  onAcknowledge,
  onPublish,
  onArchive,
  onEditDraft,
}: {
  memo: OfficeMemoDetailDto;
  busy: boolean;
  onAcknowledge: () => void;
  onPublish: () => void;
  onArchive: () => void;
  onEditDraft: () => void;
}) {
  const ackRate =
    memo.recipientCount > 0
      ? Math.round((memo.acknowledgedCount / memo.recipientCount) * 100)
      : 0;
  const tone = priorityTone(memo.priority);
  const isHtml = /<\/?[a-z][\s\S]*>/i.test(memo.body);

  return (
    <article className="mx-auto max-w-3xl overflow-hidden rounded-[1.75rem] border border-white/80 bg-white shadow-[0_30px_80px_-40px_rgba(15,23,42,0.55)] dark:border-white/10 dark:bg-slate-950">
      <div
        className={cn(
          'relative border-b border-slate-200/70 px-5 py-6 sm:px-8',
          'bg-gradient-to-br dark:border-white/10',
          tone.glow,
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] tracking-[0.14em] text-slate-400">
                {memo.referenceNo}
              </span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {KIND_LABEL[memo.kind]}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold shadow-sm',
                  tone.chip,
                )}
              >
                {memo.priority !== 'normal' ? (
                  <ShieldAlert className="h-3 w-3" />
                ) : null}
                {PRIORITY_LABEL[memo.priority]}
              </span>
            </div>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-slate-50">
              {memo.subject}
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              From {memo.author.displayName} · {AUDIENCE_LABEL[memo.audience]}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {memo.canEdit ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={onEditDraft}
                className="rounded-full"
              >
                Continue editing
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={onPublish}
                className="rounded-full"
              >
                Publish
              </Button>
            </>
          ) : null}
          {memo.canAcknowledge ? (
            <Button
              type="button"
              disabled={busy}
              onClick={onAcknowledge}
              className="rounded-full shadow-lg shadow-brand-600/20"
            >
              {busy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Acknowledge receipt
            </Button>
          ) : null}
          {memo.canArchive ? (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={onArchive}
              className="rounded-full"
            >
              <Archive className="mr-2 h-4 w-4" />
              Archive
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 border-b border-slate-200/70 px-5 py-5 dark:border-white/10 sm:grid-cols-3 sm:px-8">
        <MetaStat
          label="Issued"
          value={formatWhen(memo.publishedAt ?? memo.createdAt)}
        />
        <MetaStat
          label="Acknowledgement"
          value={
            memo.requiresAcknowledgement
              ? `${memo.acknowledgedCount}/${memo.recipientCount} · ${ackRate}%`
              : 'Not required'
          }
        />
        <MetaStat
          label="Distribution"
          value={
            memo.departments.length > 0
              ? memo.departments.map((row) => row.name).join(', ')
              : AUDIENCE_LABEL[memo.audience]
          }
        />
        {memo.myAcknowledgedAt ? (
          <div className="sm:col-span-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Acknowledged {formatWhen(memo.myAcknowledgedAt)}
            </div>
          </div>
        ) : null}
      </div>

      <div className="px-5 py-7 sm:px-8 sm:py-9">
        {isHtml ? (
          <RichTextContent
            html={memo.body}
            className="text-[15px] leading-7 [&_a]:text-brand-600 [&_a]:underline [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5"
          />
        ) : (
          <div className="whitespace-pre-wrap text-[15px] leading-7 text-slate-800 dark:text-slate-100">
            {memo.body}
          </div>
        )}
      </div>
    </article>
  );
}

function MetaStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-100">
        {value}
      </p>
    </div>
  );
}
