'use client';

import { useProject } from '@saas/hooks';
import Link from 'next/link';
import { use } from 'react';
import { ProjectDetailView } from '../../../../components/projects/project-detail-view';
import { ProjectsAddonGate } from '../../../../components/projects/projects-addon-gate';

export default function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: project, isLoading } = useProject(id, true);

  return (
    <ProjectsAddonGate
      title={project?.name ?? 'Project'}
      description="Project details, tasks, milestones, and team"
      action={
        <Link
          href="/dashboard/projects/list"
          className="inline-flex items-center rounded-xl border border-white/60 bg-white/50 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm backdrop-blur-sm hover:bg-white/70 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200"
        >
          Back
        </Link>
      }
    >
      {isLoading || !project ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading project…</p>
        </div>
      ) : (
        <ProjectDetailView project={project} />
      )}
    </ProjectsAddonGate>
  );
}
