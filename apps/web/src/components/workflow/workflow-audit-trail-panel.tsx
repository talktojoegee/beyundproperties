'use client';

import type { WorkflowActionDto } from '@saas/types';
import { Badge, Card, CardBody, CardHeader, cn, formatDisplayDateTime } from '@saas/ui';
import {
  ArrowRightLeft,
  CheckCircle2,
  CircleHelp,
  Clock3,
  FileText,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { useMemo } from 'react';
import { WorkflowActionBadge } from './workflow-shared';
import { WorkflowTimeline, WorkflowTimelineItem } from './workflow-timeline';
import type { WorkflowTimelineTone } from './workflow-timeline';

function actionTone(actionType: string): WorkflowTimelineTone {
  if (actionType === 'final_approve' || actionType === 'approve') {
    return 'success';
  }
  if (actionType === 'reject') {
    return 'danger';
  }
  if (
    actionType === 'return' ||
    actionType === 'request_clarification' ||
    actionType === 'hold'
  ) {
    return 'warning';
  }
  if (actionType === 'submit') {
    return 'active';
  }
  return 'neutral';
}

function actionIcon(actionType: string) {
  const className = 'h-4 w-4';
  switch (actionType) {
    case 'final_approve':
    case 'approve':
      return <CheckCircle2 className={className} />;
    case 'reject':
      return <XCircle className={className} />;
    case 'return':
      return <RotateCcw className={className} />;
    case 'request_clarification':
      return <CircleHelp className={className} />;
    case 'submit':
      return <Send className={className} />;
    case 'forward':
      return <ArrowRightLeft className={className} />;
    default:
      return <FileText className={className} />;
  }
}

function sortActionsDesc(actions: WorkflowActionDto[]) {
  return [...actions].sort(
    (left, right) =>
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );
}

export function WorkflowAuditTrailPanel({
  actions,
}: {
  actions: WorkflowActionDto[];
}) {
  const sortedActions = useMemo(() => sortActionsDesc(actions), [actions]);

  return (
    <Card>
      <CardHeader
        title="Audit trail"
        description="Most recent actions first"
      />
      <CardBody>
        {sortedActions.length === 0 ? (
          <p className="text-sm text-slate-500">No actions recorded yet.</p>
        ) : (
          <WorkflowTimeline>
            {sortedActions.map((action, index) => (
              <WorkflowTimelineItem
                key={action.id}
                icon={actionIcon(action.actionType)}
                tone={actionTone(action.actionType)}
                isLast={index === sortedActions.length - 1}
              >
                <div
                  className={cn(
                    'rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60',
                    action.actionType === 'submit' &&
                      'border-brand-200 bg-brand-50/30 dark:border-brand-900/40 dark:bg-brand-950/20',
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <WorkflowActionBadge actionType={action.actionType} />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {action.actorName ?? 'System'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock3 className="h-3.5 w-3.5" />
                      {formatDisplayDateTime(action.createdAt)}
                    </span>
                  </div>

                  {action.newStatus !== action.previousStatus ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <Badge tone="gray">
                        {action.previousStatus.replace(/_/g, ' ')}
                      </Badge>
                      <span aria-hidden>→</span>
                      <Badge tone="blue">
                        {action.newStatus.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  ) : null}

                  {action.comment ? (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {action.comment}
                    </p>
                  ) : null}

                  {action.reason ? (
                    <p className="mt-2 text-sm text-slate-500">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Reason:
                      </span>{' '}
                      {action.reason}
                    </p>
                  ) : null}
                </div>
              </WorkflowTimelineItem>
            ))}
          </WorkflowTimeline>
        )}
      </CardBody>
    </Card>
  );
}
