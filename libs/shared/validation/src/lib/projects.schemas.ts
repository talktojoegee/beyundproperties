import { z } from 'zod';
import { paginationSchema } from './property.schemas';

export const projectStatusEnum = z.enum([
  'planning',
  'active',
  'on_hold',
  'completed',
  'cancelled',
]);

export const projectPriorityEnum = z.enum(['low', 'medium', 'high', 'urgent']);

export const projectTaskStatusEnum = z.enum([
  'todo',
  'in_progress',
  'review',
  'done',
  'cancelled',
]);

export const projectMilestoneStatusEnum = z.enum(['pending', 'completed']);

export const projectMemberRoleEnum = z.enum([
  'owner',
  'manager',
  'member',
  'viewer',
]);

export const projectMemberStatusEnum = z.enum(['active', 'disengaged']);

export const projectColorEnum = z.enum([
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#06b6d4',
  '#64748b',
]);

export const projectCurrencyEnum = z.enum(['NGN', 'USD', 'EUR', 'GBP']);

const projectDateRangeSchema = {
  dateFrom: z.string().date().optional(),
  dateTo: z.string().date().optional(),
};

export const listProjectsSchema = paginationSchema.extend({
  status: projectStatusEnum.optional(),
  priority: projectPriorityEnum.optional(),
  propertyId: z.string().uuid().optional(),
  dueDateFrom: z.string().date().optional(),
  dueDateTo: z.string().date().optional(),
  ...projectDateRangeSchema,
  mine: z.coerce.boolean().optional(),
});

export const projectsOverviewSchema = z.object({
  ...projectDateRangeSchema,
});

export const listProjectBoardSchema = z.object({
  projectId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  ...projectDateRangeSchema,
});

const projectDateRefinement = (
  data: { startDate?: string; dueDate?: string },
  ctx: z.RefinementCtx,
  options?: { requireFutureStart?: boolean },
) => {
  if (options?.requireFutureStart && data.startDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = today.toISOString().slice(0, 10);
    if (data.startDate < todayIso) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Start date cannot be in the past',
        path: ['startDate'],
      });
    }
  }

  if (data.startDate && data.dueDate && data.dueDate < data.startDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Due date cannot be before start date',
      path: ['dueDate'],
    });
  }
};

const projectBodySchema = z.object({
  propertyId: z.string().uuid().optional(),
  code: z.string().max(50).optional(),
  name: z.string().min(1).max(255),
  description: z.string().max(50000).optional(),
  status: projectStatusEnum.optional(),
  priority: projectPriorityEnum.optional(),
  startDate: z.string().date().optional(),
  dueDate: z.string().date().optional(),
  budget: z.coerce.number().min(0).optional(),
  managerEmployeeId: z.string().uuid().optional(),
  teamEmployeeIds: z.array(z.string().uuid()).max(50).optional(),
  progressPercent: z.coerce.number().int().min(0).max(100).optional(),
  color: projectColorEnum.optional(),
  estimatedCost: z.coerce.number().min(0).optional(),
  actualCost: z.coerce.number().min(0).optional(),
  currency: projectCurrencyEnum.optional(),
});

export const createProjectSchema = projectBodySchema.superRefine((data, ctx) =>
  projectDateRefinement(data, ctx, { requireFutureStart: true }),
);

export const updateProjectSchema = projectBodySchema
  .partial()
  .superRefine((data, ctx) => projectDateRefinement(data, ctx));

export const listProjectTasksSchema = paginationSchema.extend({
  projectId: z.string().uuid().optional(),
  status: projectTaskStatusEnum.optional(),
  priority: projectPriorityEnum.optional(),
  assigneeEmployeeId: z.string().uuid().optional(),
  assigneeEmployeeIds: z.array(z.string().uuid()).max(50).optional(),
  milestoneId: z.string().uuid().optional(),
  ...projectDateRangeSchema,
  mine: z.coerce.boolean().optional(),
});

const projectTaskDateRefinement = (
  data: { startDate?: string; dueDate?: string },
  ctx: z.RefinementCtx,
) => {
  if (data.startDate && data.dueDate && data.dueDate < data.startDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Due date cannot be before start date',
      path: ['dueDate'],
    });
  }
};

const projectTaskBodySchema = z.object({
  projectId: z.string().uuid(),
  milestoneId: z.string().uuid().optional(),
  title: z.string().min(1).max(255),
  description: z.string().max(10000).optional(),
  status: projectTaskStatusEnum.optional(),
  priority: projectPriorityEnum.optional(),
  assigneeEmployeeId: z.string().uuid().optional(),
  assigneeEmployeeIds: z.array(z.string().uuid()).max(50).optional(),
  startDate: z.string().date().optional(),
  dueDate: z.string().date().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  estimatedHours: z.coerce.number().min(0).optional(),
});

export const createProjectTaskSchema = projectTaskBodySchema.superRefine(
  projectTaskDateRefinement,
);

export const updateProjectTaskSchema = projectTaskBodySchema
  .omit({ projectId: true })
  .partial()
  .superRefine(projectTaskDateRefinement);

export const updateProjectTaskStatusSchema = z.object({
  status: projectTaskStatusEnum,
});

export const createProjectMilestoneSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().max(5000).optional(),
  dueDate: z.string().date().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const updateProjectMilestoneSchema = createProjectMilestoneSchema
  .omit({ projectId: true })
  .partial()
  .extend({
    status: projectMilestoneStatusEnum.optional(),
  });

export const listProjectMilestonesSchema = paginationSchema.extend({
  projectId: z.string().uuid().optional(),
  status: projectMilestoneStatusEnum.optional(),
  search: z.string().max(255).optional(),
  ...projectDateRangeSchema,
});

export const projectMilestonesOverviewSchema = z.object({
  projectId: z.string().uuid().optional(),
  ...projectDateRangeSchema,
});

export const createProjectMemberSchema = z.object({
  projectId: z.string().uuid(),
  employeeId: z.string().uuid().optional(),
  membershipId: z.string().uuid().optional(),
  role: projectMemberRoleEnum.optional(),
});

export const updateProjectMemberSchema = z.object({
  role: projectMemberRoleEnum.optional(),
  status: projectMemberStatusEnum.optional(),
});

export const createProjectTaskCommentSchema = z.object({
  body: z.string().min(1).max(5000),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type CreateProjectTaskInput = z.infer<typeof createProjectTaskSchema>;
export type UpdateProjectTaskInput = z.infer<typeof updateProjectTaskSchema>;
export type UpdateProjectTaskStatusInput = z.infer<
  typeof updateProjectTaskStatusSchema
>;
export type CreateProjectMilestoneInput = z.infer<typeof createProjectMilestoneSchema>;
export type UpdateProjectMilestoneInput = z.infer<typeof updateProjectMilestoneSchema>;
export type CreateProjectMemberInput = z.infer<typeof createProjectMemberSchema>;
export type UpdateProjectMemberInput = z.infer<typeof updateProjectMemberSchema>;
export type CreateProjectTaskCommentInput = z.infer<
  typeof createProjectTaskCommentSchema
>;
