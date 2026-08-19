'use client';

import { useCrmPipelineBoard, useMoveCrmLeadStage } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { PageHeader } from '@saas/navigation';
import type { CrmPipelineColumnDto } from '@saas/types';
import { Badge, Button, CurrencyDisplay, cn } from '@saas/ui';
import { useQueryClient } from '@tanstack/react-query';
import { GripVertical, Inbox } from 'lucide-react';
import Link from 'next/link';
import { DragEvent, useRef, useState } from 'react';
import {
  getStageBadgeTone,
  getStageGlassAccent,
} from '../../../../lib/crm-utils';

type PipelineColumn = CrmPipelineColumnDto;

const LEAD_DRAG_TYPE = 'application/crm-lead-id';

function PipelineColumnSkeleton() {
  return (
    <div className="min-w-[300px] flex-1">
      <div className="glass-card flex h-[calc(100dvh-13rem)] min-h-[420px] max-h-[720px] animate-pulse flex-col overflow-hidden rounded-3xl">
        <div className="border-b border-white/40 px-5 py-4 dark:border-white/5">
          <div className="h-6 w-28 rounded-full bg-white/50 dark:bg-white/10" />
        </div>
        <div className="flex-1 space-y-3 overflow-hidden p-4">
          <div className="h-28 rounded-2xl bg-white/80 dark:bg-slate-800/60" />
          <div className="h-28 rounded-2xl bg-white/80 dark:bg-slate-800/60" />
        </div>
      </div>
    </div>
  );
}

function optimisticallyMoveLead(
  board: PipelineColumn[],
  leadId: string,
  stageId: string,
): PipelineColumn[] {
  const lead = board
    .flatMap((column) => column.leads)
    .find((item) => item.id === leadId);
  if (!lead) {
    return board;
  }

  const updatedLead = { ...lead, pipelineStageId: stageId };

  return board.map((column) => {
    const leads = column.leads.filter((item) => item.id !== leadId);
    const wasInColumn = leads.length !== column.leads.length;
    if (column.stage.id === stageId) {
      return {
        ...column,
        leads: [...leads, updatedLead],
        total: column.total + (wasInColumn ? 0 : 1),
      };
    }
    return {
      ...column,
      leads,
      total: Math.max(0, column.total - (wasInColumn ? 1 : 0)),
    };
  });
}

export default function CrmPipelinePage() {
  const queryClient = useQueryClient();
  const [columnLimit, setColumnLimit] = useState(20);
  const boardParams = { limit: columnLimit };
  const { data: board, isLoading } = useCrmPipelineBoard(boardParams);
  const moveStage = useMoveCrmLeadStage();
  const [error, setError] = useState<string | null>(null);
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);
  const isDraggingRef = useRef(false);
  const boardQueryKey = ['crm', 'leads', 'pipeline', boardParams] as const;
  const canLoadMore = board?.some((column) => column.hasMore) ?? false;

  async function handleMove(leadId: string, stageId: string) {
    if (!board) {
      return;
    }

    const lead = board
      .flatMap((column) => column.leads)
      .find((item) => item.id === leadId);
    if (!lead || lead.pipelineStageId === stageId) {
      return;
    }

    setError(null);

    const previousBoard = board;
    queryClient.setQueryData<PipelineColumn[]>(
      boardQueryKey,
      optimisticallyMoveLead(board, leadId, stageId),
    );

    try {
      await moveStage.mutateAsync({
        id: leadId,
        input: { pipelineStageId: stageId },
      });
    } catch (moveError) {
      queryClient.setQueryData(boardQueryKey, previousBoard);
      setError(
        moveError instanceof ApiError
          ? moveError.message
          : 'Failed to move lead',
      );
    }
  }

  function handleDragStart(event: DragEvent<HTMLDivElement>, leadId: string) {
    isDraggingRef.current = true;
    setDraggedLeadId(leadId);
    event.dataTransfer.setData(LEAD_DRAG_TYPE, leadId);
    event.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd() {
    setDraggedLeadId(null);
    setDragOverStageId(null);
    window.setTimeout(() => {
      isDraggingRef.current = false;
    }, 0);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>, stageId: string) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setDragOverStageId(stageId);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, stageId: string) {
    event.preventDefault();
    const leadId = event.dataTransfer.getData(LEAD_DRAG_TYPE);
    setDragOverStageId(null);
    setDraggedLeadId(null);
    if (leadId) {
      void handleMove(leadId, stageId);
    }
  }

  return (
    <>
      <PageHeader
        title="Sales Pipeline"
        description="Drag leads between stages or use the stage selector"
        action={
          canLoadMore ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setColumnLimit((current) => Math.min(100, current + 20))}
            >
              Load more
            </Button>
          ) : undefined
        }
      />

      {error ? (
        <p className="mb-4 rounded-2xl border border-rose-200/60 bg-rose-50/80 px-4 py-3 text-sm text-rose-700 backdrop-blur-sm dark:border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <div className="flex gap-5 overflow-x-auto pb-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <PipelineColumnSkeleton key={index} />
          ))}
        </div>
      ) : (
        <div className="flex gap-5 overflow-x-auto pb-6">
          {board?.map((column) => {
            const accent = getStageGlassAccent(column.stage.color);
            const isDropTarget = dragOverStageId === column.stage.id;

            return (
              <div key={column.stage.id} className="min-w-[300px] flex-1">
                <div
                  className={cn(
                    'glass-card group relative flex h-[calc(100dvh-13rem)] min-h-[420px] max-h-[720px] flex-col overflow-hidden rounded-3xl ring-1 transition-all duration-300 ease-out',
                    accent.ring,
                    isDropTarget &&
                      'ring-2 ring-brand-500/60 shadow-[0_0_0_4px_rgba(192,0,0,0.08)]',
                  )}
                >
                  <div
                    className={cn(
                      'pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent opacity-80',
                      accent.glow,
                    )}
                  />
                  <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/30 blur-2xl dark:bg-white/5" />

                  <div className="relative shrink-0 border-b border-white/40 px-5 py-4 dark:border-white/5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn(
                            'h-2.5 w-2.5 shrink-0 rounded-full shadow-lg',
                            accent.dot,
                          )}
                        />
                        <Badge tone={getStageBadgeTone(column.stage.color)}>
                          {column.stage.label}
                        </Badge>
                      </div>
                      <span className="flex h-7 min-w-7 items-center justify-center rounded-full border border-white/50 bg-white/50 px-2 text-xs font-semibold tabular-nums text-slate-600 backdrop-blur-sm dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                        {column.total ?? column.leads.length}
                      </span>
                    </div>
                  </div>

                  <div
                    className={cn(
                      'relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4 transition-colors',
                      isDropTarget && 'bg-brand-500/5',
                    )}
                    onDragOver={(event) =>
                      handleDragOver(event, column.stage.id)
                    }
                    onDragEnter={(event) =>
                      handleDragOver(event, column.stage.id)
                    }
                    onDragLeave={(event) => {
                      if (
                        event.currentTarget.contains(
                          event.relatedTarget as Node | null,
                        )
                      ) {
                        return;
                      }
                      setDragOverStageId(null);
                    }}
                    onDrop={(event) => handleDrop(event, column.stage.id)}
                  >
                    <div className="flex min-h-full flex-col gap-3">
                      {column.leads.length === 0 ? (
                        <div
                          className={cn(
                            'pipeline-empty-state flex flex-1 flex-col items-center justify-center rounded-2xl px-4 py-10 text-center transition-colors',
                            isDropTarget &&
                              'border-brand-400/50 bg-brand-50/40 dark:bg-brand-950/20',
                          )}
                        >
                          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-slate-500 shadow-sm dark:border-white/10 dark:bg-slate-800 dark:text-slate-400">
                            <Inbox className="h-5 w-5" />
                          </div>
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {isDropTarget ? 'Drop lead here' : 'No leads yet'}
                          </p>
                          <p className="mt-1 max-w-[200px] text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            {isDropTarget
                              ? 'Release to move the lead into this stage'
                              : 'Leads moved here will appear in this column'}
                          </p>
                        </div>
                      ) : (
                        column.leads.map((lead) => {
                          const isDragging = draggedLeadId === lead.id;

                          return (
                            <div
                              key={lead.id}
                              draggable
                              onDragStart={(event) =>
                                handleDragStart(event, lead.id)
                              }
                              onDragEnd={handleDragEnd}
                              className={cn(
                                'pipeline-lead-card group/lead relative cursor-grab overflow-hidden rounded-2xl border-l-[3px] p-4 transition-all duration-200 active:cursor-grabbing',
                                accent.border,
                                isDragging &&
                                  'scale-[0.98] opacity-50 shadow-none ring-2 ring-brand-400/40',
                              )}
                            >
                              <div className="relative space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div
                                    className="flex shrink-0 cursor-grab items-center pt-0.5 text-slate-400 active:cursor-grabbing dark:text-slate-500"
                                    aria-hidden
                                  >
                                    <GripVertical className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <Link
                                      href={`/dashboard/crm/leads/${lead.id}`}
                                      draggable={false}
                                      onClick={(event) => {
                                        if (isDraggingRef.current) {
                                          event.preventDefault();
                                        }
                                      }}
                                      className="block text-[15px] font-semibold leading-snug text-slate-900 transition-colors hover:text-brand-600 dark:text-white dark:hover:text-brand-400"
                                    >
                                      {lead.title}
                                    </Link>
                                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                                      {lead.contactName ?? 'No contact'}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
                                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Value
                                  </span>
                                  {lead.value != null && lead.value !== '' ? (
                                    <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                                      <CurrencyDisplay value={lead.value} />
                                    </span>
                                  ) : (
                                    <span className="text-sm text-slate-400 dark:text-slate-500">
                                      —
                                    </span>
                                  )}
                                </div>

                                <div>
                                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Stage
                                  </label>
                                  <select
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                                    value={lead.pipelineStageId}
                                    onMouseDown={(event) =>
                                      event.stopPropagation()
                                    }
                                    onChange={(event) =>
                                      void handleMove(
                                        lead.id,
                                        event.target.value,
                                      )
                                    }
                                  >
                                    {board.map((option) => (
                                      <option
                                        key={option.stage.id}
                                        value={option.stage.id}
                                      >
                                        {option.stage.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
