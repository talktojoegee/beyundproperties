'use client';

import type { WorkflowStepDto } from '@saas/types';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  cn,
  formatDisplayDateTime,
} from '@saas/ui';
import { CheckCircle2, Circle, Clock3, UserRound } from 'lucide-react';
import { useMemo } from 'react';
import { WorkflowTimeline, WorkflowTimelineItem } from './workflow-timeline';
import type { WorkflowTimelineTone } from './workflow-timeline';

function stepTone(status: string): WorkflowTimelineTone {
  if (status === 'completed') return 'completed';
  if (status === 'active') return 'active';
  return 'pending';
}

function stepIcon(status: string) {
  const className = 'h-4 w-4';
  if (status === 'completed') {
    return <CheckCircle2 className={className} />;
  }
  if (status === 'active') {
    return <Clock3 className={className} />;
  }
  return <Circle className={className} />;
}

function StepStatusBadge({ status }: { status: string }) {
  const tone =
    status === 'completed' ? 'green' : status === 'active' ? 'amber' : 'gray';

  return (
    <Badge tone={tone}>
      {status === 'completed'
        ? 'Completed'
        : status === 'active'
          ? 'Active'
          : status.replace(/_/g, ' ')}
    </Badge>
  );
}

function sortStepsDesc(steps: WorkflowStepDto[]) {
  return [...steps].sort((left, right) => right.stepOrder - left.stepOrder);
}

export function WorkflowChainPanel({ steps }: { steps: WorkflowStepDto[] }) {
  const sortedSteps = useMemo(() => sortStepsDesc(steps), [steps]);

  if (sortedSteps.length === 0) {
    return (
      <Card>
        <CardHeader title="Approval chain" />
        <CardBody>
          <p className="text-sm text-slate-500">
            No approval steps yet. Submit the request to start the chain.
          </p>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Approval chain"
        description="Current step first, then earlier approvers"
      />
      <CardBody>
        <WorkflowTimeline>
          {sortedSteps.map((step, index) => (
            <WorkflowTimelineItem
              key={step.id}
              icon={stepIcon(step.status)}
              tone={stepTone(step.status)}
              isLast={index === sortedSteps.length - 1}
            >
              <div
                className={cn(
                  'rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60',
                  step.status === 'active' &&
                    'border-amber-200 bg-amber-50/40 shadow-amber-100/60 dark:border-amber-900/40 dark:bg-amber-950/20',
                  step.status === 'completed' &&
                    'border-emerald-100 dark:border-emerald-900/30',
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <UserRound className="h-4 w-4 text-slate-400" />
                    {step.assigneeName ?? 'Unassigned'}
                  </span>
                  <StepStatusBadge status={step.status} />
                  <Badge tone="gray">Step {step.stepOrder}</Badge>
                </div>

                <p
                  className={cn(
                    'mt-2 text-xs text-slate-500',
                    step.status === 'active' && 'font-medium text-amber-700 dark:text-amber-300',
                    step.status === 'completed' && 'text-emerald-700 dark:text-emerald-300',
                  )}
                >
                  {step.completedAt
                    ? `Completed ${formatDisplayDateTime(step.completedAt)}`
                    : step.status === 'active'
                      ? 'Currently awaiting action'
                      : step.dueAt
                        ? `Due ${formatDisplayDateTime(step.dueAt)}`
                        : `Added ${formatDisplayDateTime(step.createdAt)}`}
                </p>
              </div>
            </WorkflowTimelineItem>
          ))}
        </WorkflowTimeline>
      </CardBody>
    </Card>
  );
}
