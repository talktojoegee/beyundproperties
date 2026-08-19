import {
  getProjectPriorityLabel,
  getProjectStatusLabel,
  getProjectTaskStatusLabel,
} from '@saas/constants';
import { Badge } from '@saas/ui';

export function ProjectStatusBadge({ status }: { status: string }) {
  const tone =
    status === 'active'
      ? 'green'
      : status === 'completed'
        ? 'blue'
        : status === 'on_hold'
          ? 'amber'
          : status === 'cancelled'
            ? 'gray'
            : 'gray';
  return <Badge tone={tone}>{getProjectStatusLabel(status) ?? status}</Badge>;
}

export function ProjectPriorityBadge({ priority }: { priority: string }) {
  const tone =
    priority === 'urgent'
      ? 'red'
      : priority === 'high'
        ? 'amber'
        : priority === 'low'
          ? 'gray'
          : 'blue';
  return (
    <Badge tone={tone}>{getProjectPriorityLabel(priority) ?? priority}</Badge>
  );
}

export function ProjectTaskStatusBadge({ status }: { status: string }) {
  const tone =
    status === 'done'
      ? 'green'
      : status === 'in_progress'
        ? 'blue'
        : status === 'review'
          ? 'amber'
          : status === 'cancelled'
            ? 'gray'
            : 'gray';
  return (
    <Badge tone={tone}>{getProjectTaskStatusLabel(status) ?? status}</Badge>
  );
}
