'use client';

import { useProjectMilestone } from '@saas/hooks';
import Link from 'next/link';
import { use } from 'react';
import { ProjectMilestoneDetailView } from '../../../../../components/projects/project-milestone-detail-view';
import { ProjectsAddonGate } from '../../../../../components/projects/projects-addon-gate';

export default function ProjectMilestoneDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: milestone, isLoading } = useProjectMilestone(id, true);

  return (
    <ProjectsAddonGate
      title={milestone?.name ?? 'Milestone'}
      description="Tasks linked to this milestone"
      action={
        <div className="flex flex-wrap gap-2">
          {milestone?.projectId ? (
            <Link
              href={`/dashboard/projects/${milestone.projectId}`}
              className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
            >
              View project
            </Link>
          ) : null}
          <Link
            href="/dashboard/projects/milestones"
            className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
          >
            Back to milestones
          </Link>
        </div>
      }
    >
      {isLoading || !milestone ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading milestone…</p>
        </div>
      ) : (
        <ProjectMilestoneDetailView milestone={milestone} />
      )}
    </ProjectsAddonGate>
  );
}
