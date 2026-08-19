'use client';

import { useCreateProject } from '@saas/hooks';
import { ApiError } from '@saas/api-client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  ProjectForm,
  emptyProjectFormState,
  projectFormToInput,
} from '../../../../components/projects/project-form';
import { ProjectsAddonGate } from '../../../../components/projects/projects-addon-gate';

export default function NewProjectPage() {
  const router = useRouter();
  const createProject = useCreateProject();
  const [form, setForm] = useState(emptyProjectFormState);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    try {
      const project = await createProject.mutateAsync(projectFormToInput(form));
      router.push(`/dashboard/projects/${project.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create project');
    }
  }

  return (
    <ProjectsAddonGate
      title="New Project"
      description="Create a project to organize tasks, milestones, and team work"
    >
      <ProjectForm
        form={form}
        setForm={setForm}
        onSubmit={handleSubmit}
        submitLabel="Create Project"
        cancelHref="/dashboard/projects/list"
        error={error}
        isSubmitting={createProject.isPending}
      />
    </ProjectsAddonGate>
  );
}
