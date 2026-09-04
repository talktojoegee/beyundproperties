import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ObjectStorageService, PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import {
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  PROJECT_TASK_STATUSES,
  getProjectPriorityLabel,
  getProjectStatusLabel,
  getProjectTaskStatusLabel,
} from '@saas/constants';
import {
  CreateProjectInput,
  CreateProjectMemberInput,
  CreateProjectMilestoneInput,
  CreateProjectTaskCommentInput,
  CreateProjectTaskInput,
  UpdateProjectInput,
  UpdateProjectMemberInput,
  UpdateProjectMilestoneInput,
  UpdateProjectTaskInput,
} from '@saas/validation';

const PROJECT_SUMMARY_INCLUDE = {
  property: { select: { name: true } },
  manager: { select: { firstName: true, lastName: true } },
  _count: {
    select: {
      tasks: { where: { status: { not: 'cancelled' as const } } },
      members: { where: { status: 'active' as const } },
    },
  },
  tasks: { where: { status: 'done' as const }, select: { id: true } },
} satisfies Prisma.ProjectInclude;

const TASK_DTO_INCLUDE = {
  project: { select: { name: true } },
  assignees: {
    include: {
      employee: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'asc' as const },
  },
  milestone: { select: { name: true } },
  createdBy: {
    include: { user: { select: { firstName: true, lastName: true } } },
  },
  completedBy: {
    include: { user: { select: { firstName: true, lastName: true } } },
  },
  _count: { select: { comments: true } },
} satisfies Prisma.ProjectTaskInclude;

const MILESTONE_DTO_INCLUDE = {
  project: { select: { name: true } },
  _count: {
    select: {
      tasks: { where: { status: { not: 'cancelled' as const } } },
    },
  },
  tasks: { where: { status: 'done' as const }, select: { id: true } },
} satisfies Prisma.ProjectMilestoneInclude;

const PROJECT_MEMBER_INCLUDE = {
  employee: {
    select: {
      firstName: true,
      lastName: true,
      employeeNumber: true,
      jobTitle: true,
      documents: {
        where: { type: 'profile_picture' as const },
        take: 1,
        select: { filePath: true },
      },
    },
  },
} satisfies Prisma.ProjectMemberInclude;

type ProjectSummaryRow = Prisma.ProjectGetPayload<{
  include: typeof PROJECT_SUMMARY_INCLUDE;
}>;

type ProjectTaskRow = Prisma.ProjectTaskGetPayload<{
  include: typeof TASK_DTO_INCLUDE;
}>;

function formatDate(value: Date | null | undefined) {
  if (!value) return null;
  return value.toISOString().slice(0, 10);
}

function formatDateTime(value: Date | null | undefined) {
  if (!value) return null;
  return value.toISOString();
}

function buildDateRangeBounds(dateFrom?: string, dateTo?: string) {
  return {
    from: dateFrom ? new Date(`${dateFrom}T00:00:00`) : undefined,
    to: dateTo ? new Date(`${dateTo}T23:59:59.999`) : undefined,
  };
}

function buildMilestoneDateRangeFilter(
  dateFrom?: string,
  dateTo?: string,
): Prisma.ProjectMilestoneWhereInput | undefined {
  const { from, to } = buildDateRangeBounds(dateFrom, dateTo);
  if (!from && !to) {
    return undefined;
  }

  const dueDateInRange: Prisma.DateTimeNullableFilter = {
    ...(from ? { gte: from } : {}),
    ...(to ? { lte: to } : {}),
  };

  return {
    OR: [{ dueDate: dueDateInRange }, { dueDate: null }],
  };
}

function buildProjectDateRangeFilter(
  dateFrom?: string,
  dateTo?: string,
): Prisma.ProjectWhereInput | undefined {
  const { from, to } = buildDateRangeBounds(dateFrom, dateTo);
  if (!from && !to) {
    return undefined;
  }

  const dateInRange = (
    field: 'startDate' | 'dueDate',
  ): Prisma.ProjectWhereInput => ({
    [field]: {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    },
  });

  const conditions: Prisma.ProjectWhereInput[] = [
    dateInRange('startDate'),
    dateInRange('dueDate'),
  ];

  if (from && to) {
    conditions.push({
      AND: [
        { OR: [{ startDate: { lte: to } }, { startDate: null }] },
        { OR: [{ dueDate: { gte: from } }, { dueDate: null }] },
      ],
    });
  }

  return { OR: conditions };
}

function buildTaskDateRangeFilter(
  dateFrom?: string,
  dateTo?: string,
): Prisma.ProjectTaskWhereInput | undefined {
  const { from, to } = buildDateRangeBounds(dateFrom, dateTo);
  if (!from && !to) {
    return undefined;
  }

  const dateInRange = (
    field: 'startDate' | 'dueDate',
  ): Prisma.ProjectTaskWhereInput => ({
    [field]: {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    },
  });

  const projectDateFilter = buildProjectDateRangeFilter(dateFrom, dateTo);
  const conditions: Prisma.ProjectTaskWhereInput[] = [
    dateInRange('startDate'),
    dateInRange('dueDate'),
  ];

  if (projectDateFilter) {
    conditions.push({
      AND: [
        { startDate: null },
        { dueDate: null },
        { project: projectDateFilter },
      ],
    });
  }

  return { OR: conditions };
}

function buildMonthlyTrendBuckets(dateFrom?: string, dateTo?: string) {
  const start = dateFrom
    ? new Date(dateFrom)
    : new Date(new Date().getFullYear(), 0, 1);
  const end = dateTo ? new Date(dateTo) : new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  const buckets: Array<{
    month: string;
    label: string;
    completed: number;
    created: number;
  }> = [];

  const cursor = new Date(start);
  while (cursor <= end) {
    const month = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
    const label = cursor.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
    buckets.push({ month, label, completed: 0, created: 0 });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return { buckets, start, end };
}

function mapCountStats<TRow extends { _count: { _all: number } }>(
  rows: ReadonlyArray<TRow>,
  getKey: (row: TRow) => string,
  options: ReadonlyArray<{ value: string; label: string }>,
  labelFn: (value: string) => string | null,
) {
  const countMap = new Map<string, number>(
    rows.map((row) => [getKey(row), row._count._all]),
  );

  return options
    .map((option) => ({
      key: option.value,
      label: labelFn(option.value) ?? option.label,
      count: countMap.get(option.value) ?? 0,
    }))
    .filter((item) => item.count > 0);
}

function employeeName(
  employee?: {
    firstName: string;
    lastName: string;
  } | null,
) {
  if (!employee) return null;
  return `${employee.firstName} ${employee.lastName}`.trim();
}

function membershipUserName(
  membership?: {
    user: { firstName: string | null; lastName: string | null };
  } | null,
) {
  if (!membership?.user) return null;
  return (
    `${membership.user.firstName ?? ''} ${membership.user.lastName ?? ''}`.trim() ||
    null
  );
}

function computeProgressPercent(completed: number, total: number) {
  if (total === 0) return 0;
  return Math.round((completed / total) * 100);
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

  private employeePhotoUrl(
    documents?: Array<{ filePath: string }>,
  ): string | null {
    const filePath = documents?.[0]?.filePath;
    if (!filePath) return null;
    return this.objectStorage.resolveFileUrl(filePath, 'hr-employees');
  }

  async getOverview(
    tenantId: string,
    userId?: string,
    query?: { dateFrom?: string; dateTo?: string },
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const projectDateFilter = buildProjectDateRangeFilter(
      query?.dateFrom,
      query?.dateTo,
    );
    const taskDateFilter = buildTaskDateRangeFilter(
      query?.dateFrom,
      query?.dateTo,
    );
    const milestoneDateFilter = buildMilestoneDateRangeFilter(
      query?.dateFrom,
      query?.dateTo,
    );

    let employeeId: string | null = null;
    if (userId) {
      const emp = await this.prisma.hrEmployee.findFirst({
        where: { tenantId, userId, deletedAt: null },
        select: { id: true },
      });
      employeeId = emp?.id ?? null;
    }

    const projectWhere: Prisma.ProjectWhereInput = {
      tenantId,
      ...(projectDateFilter ?? {}),
    };
    const openTaskWhere: Prisma.ProjectTaskWhereInput = {
      tenantId,
      status: { in: ['todo', 'in_progress', 'review'] },
      ...(taskDateFilter ?? {}),
    };

    const taskWhere: Prisma.ProjectTaskWhereInput = {
      tenantId,
      status: { not: 'cancelled' },
      ...(taskDateFilter ?? {}),
    };

    const [
      totalProjects,
      activeProjects,
      completedProjects,
      overdueProjects,
      totalTasks,
      openTasks,
      overdueTasks,
      myOpenTasks,
      pendingMilestones,
      upcomingMilestones,
      projectStatusRows,
      taskStatusRows,
      projectPriorityRows,
    ] = await Promise.all([
      this.prisma.project.count({ where: projectWhere }),
      this.prisma.project.count({
        where: {
          ...projectWhere,
          status: { notIn: ['completed', 'cancelled'] },
        },
      }),
      this.prisma.project.count({
        where: { ...projectWhere, status: 'completed' },
      }),
      this.prisma.project.count({
        where: {
          ...projectWhere,
          status: { notIn: ['completed', 'cancelled'] },
          dueDate: { lt: today },
        },
      }),
      this.prisma.projectTask.count({ where: taskWhere }),
      this.prisma.projectTask.count({ where: openTaskWhere }),
      this.prisma.projectTask.count({
        where: {
          ...openTaskWhere,
          dueDate: { lt: today },
        },
      }),
      employeeId
        ? this.prisma.projectTask.count({
            where: {
              ...openTaskWhere,
              assignees: { some: { employeeId } },
            },
          })
        : Promise.resolve(0),
      this.prisma.projectMilestone.count({
        where: {
          project: projectWhere,
          status: 'pending',
          ...(milestoneDateFilter ?? {}),
        },
      }),
      this.prisma.projectMilestone.count({
        where: {
          project: projectWhere,
          status: 'pending',
          OR: [{ dueDate: null }, { dueDate: { gte: today } }],
          ...(milestoneDateFilter ?? {}),
        },
      }),
      this.prisma.project.groupBy({
        by: ['status'],
        where: projectWhere,
        _count: { _all: true },
      }),
      this.prisma.projectTask.groupBy({
        by: ['status'],
        where: taskWhere,
        _count: { _all: true },
      }),
      this.prisma.project.groupBy({
        by: ['priority'],
        where: projectWhere,
        _count: { _all: true },
      }),
    ]);

    const {
      buckets: trendBuckets,
      start: trendStart,
      end: trendEnd,
    } = buildMonthlyTrendBuckets(query?.dateFrom, query?.dateTo);

    await Promise.all(
      trendBuckets.map(async (bucket, index) => {
        const [year, month] = bucket.month.split('-').map(Number);
        const monthStart = new Date(year, month - 1, 1);
        const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
        const rangeStart = monthStart < trendStart ? trendStart : monthStart;
        const rangeEnd = monthEnd > trendEnd ? trendEnd : monthEnd;

        const [completed, created] = await Promise.all([
          this.prisma.projectTask.count({
            where: {
              tenantId,
              status: 'done',
              completedAt: { gte: rangeStart, lte: rangeEnd },
            },
          }),
          this.prisma.projectTask.count({
            where: {
              tenantId,
              createdAt: { gte: rangeStart, lte: rangeEnd },
            },
          }),
        ]);

        trendBuckets[index].completed = completed;
        trendBuckets[index].created = created;
      }),
    );

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      overdueProjects,
      totalTasks,
      openTasks,
      overdueTasks,
      myOpenTasks,
      pendingMilestones,
      upcomingMilestones,
      projectsByStatus: mapCountStats(
        projectStatusRows,
        (row) => row.status,
        PROJECT_STATUSES,
        getProjectStatusLabel,
      ),
      tasksByStatus: mapCountStats(
        taskStatusRows,
        (row) => row.status,
        PROJECT_TASK_STATUSES,
        getProjectTaskStatusLabel,
      ),
      projectsByPriority: mapCountStats(
        projectPriorityRows,
        (row) => row.priority,
        PROJECT_PRIORITIES,
        getProjectPriorityLabel,
      ),
      taskCompletionTrend: trendBuckets,
    };
  }

  async listProjects(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      priority?: string;
      propertyId?: string;
      dueDateFrom?: string;
      dueDateTo?: string;
      dateFrom?: string;
      dateTo?: string;
      mine?: boolean;
    },
    userId?: string,
    membershipId?: string,
  ): Promise<PaginatedResult<ReturnType<typeof this.projectToSummary>>> {
    let employeeId: string | null = null;
    if (query.mine && userId) {
      const emp = await this.prisma.hrEmployee.findFirst({
        where: { tenantId, userId, deletedAt: null },
        select: { id: true },
      });
      employeeId = emp?.id ?? null;
    }

    if (query.mine && !membershipId && !employeeId) {
      return {
        data: [],
        meta: {
          total: 0,
          page: query.page,
          limit: query.limit,
          totalPages: 1,
        },
      };
    }

    const dueDateFilter: Prisma.DateTimeNullableFilter | undefined =
      query.dueDateFrom || query.dueDateTo
        ? {
            ...(query.dueDateFrom ? { gte: new Date(query.dueDateFrom) } : {}),
            ...(query.dueDateTo ? { lte: new Date(query.dueDateTo) } : {}),
          }
        : undefined;
    const projectDateFilter = buildProjectDateRangeFilter(
      query.dateFrom,
      query.dateTo,
    );

    const where: Prisma.ProjectWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.priority ? { priority: query.priority as never } : {}),
      ...(query.propertyId ? { propertyId: query.propertyId } : {}),
      ...(dueDateFilter ? { dueDate: dueDateFilter } : {}),
      ...(projectDateFilter ?? {}),
      ...(query.mine
        ? {
            members: {
              some: {
                OR: [
                  ...(membershipId ? [{ membershipId }] : []),
                  ...(employeeId ? [{ employeeId }] : []),
                ],
              },
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { code: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.project.count({ where }),
      this.prisma.project.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ updatedAt: 'desc' }],
        include: PROJECT_SUMMARY_INCLUDE,
      }),
    ]);

    return {
      data: rows.map((row) => this.projectToSummary(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getProject(tenantId: string, id: string, userId?: string) {
    const project = await this.requireProject(tenantId, id);
    const currentEmployeeId = userId
      ? await this.getEmployeeIdForUser(tenantId, userId)
      : null;
    await this.syncProgressCascade(id);
    const [milestones, members, recentTasks, activeTaskCount, completedTasks] =
      await Promise.all([
        this.prisma.projectMilestone.findMany({
          where: { projectId: id },
          orderBy: [{ sortOrder: 'asc' }, { dueDate: 'asc' }],
          include: MILESTONE_DTO_INCLUDE,
        }),
        this.prisma.projectMember.findMany({
          where: { projectId: id },
          orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
          include: PROJECT_MEMBER_INCLUDE,
        }),
        this.prisma.projectTask.findMany({
          where: { projectId: id },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
          take: 10,
          include: TASK_DTO_INCLUDE,
        }),
        this.prisma.projectTask.count({
          where: { projectId: id, status: { not: 'cancelled' } },
        }),
        this.prisma.projectTask.findMany({
          where: { projectId: id, status: 'done' },
          select: { id: true },
        }),
      ]);

    return {
      ...this.projectToSummary({
        ...project,
        property: project.property,
        manager: project.manager,
        _count: {
          tasks: activeTaskCount,
          members: members.filter((member) => member.status === 'active')
            .length,
        },
        tasks: completedTasks,
      }),
      description: project.description,
      budget: project.budget ? Number(project.budget) : null,
      completedAt: formatDateTime(project.completedAt),
      completedByName: project.completedBy?.user
        ? `${project.completedBy.user.firstName ?? ''} ${project.completedBy.user.lastName ?? ''}`.trim()
        : null,
      milestones: milestones.map((m) => this.milestoneToDto(m)),
      members: members.map((m) => this.memberToDto(m)),
      recentTasks: recentTasks.map((t) =>
        this.taskToDto(t, { currentEmployeeId }),
      ),
    };
  }

  async createProject(
    tenantId: string,
    input: CreateProjectInput,
    membershipId?: string,
  ) {
    if (input.propertyId) {
      await this.requireProperty(tenantId, input.propertyId);
    }
    if (input.managerEmployeeId) {
      await this.requireEmployee(tenantId, input.managerEmployeeId);
    }
    for (const employeeId of input.teamEmployeeIds ?? []) {
      await this.requireEmployee(tenantId, employeeId);
    }

    const created = await this.prisma.$transaction(
      async (tx): Promise<ProjectSummaryRow> => {
        const project = await tx.project.create({
          data: {
            tenantId,
            propertyId: input.propertyId,
            code: input.code,
            name: input.name,
            description: input.description,
            status: input.status ?? 'planning',
            priority: input.priority ?? 'medium',
            startDate: input.startDate ? new Date(input.startDate) : undefined,
            dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
            budget: input.budget,
            managerEmployeeId: input.managerEmployeeId,
            progressPercent: 0,
            color: input.color,
            estimatedCost: input.estimatedCost,
            actualCost: input.actualCost,
            currency: input.currency ?? 'NGN',
            createdByMembershipId: membershipId,
          },
          include: PROJECT_SUMMARY_INCLUDE,
        });

        if (input.managerEmployeeId) {
          await this.syncManagerMember(tx, project.id, input.managerEmployeeId);
        }

        const teamIds = input.teamEmployeeIds ?? [];
        if (teamIds.length) {
          await this.syncTeamMembers(tx, tenantId, project.id, teamIds, {
            managerEmployeeId: input.managerEmployeeId,
          });
        }

        return tx.project.findUniqueOrThrow({
          where: { id: project.id },
          include: PROJECT_SUMMARY_INCLUDE,
        });
      },
    );

    return this.projectToSummary(created as ProjectSummaryRow);
  }

  async updateProject(
    tenantId: string,
    id: string,
    input: UpdateProjectInput,
    membershipId?: string,
  ) {
    const existing = await this.requireProject(tenantId, id);
    if (input.propertyId) {
      await this.requireProperty(tenantId, input.propertyId);
    }
    if (input.managerEmployeeId) {
      await this.requireEmployee(tenantId, input.managerEmployeeId);
    }

    const isCompleting =
      input.status === 'completed' && existing.status !== 'completed';
    const isReopening =
      input.status !== undefined &&
      input.status !== 'completed' &&
      existing.status === 'completed';

    const updated = await this.prisma.$transaction(
      async (tx): Promise<ProjectSummaryRow> => {
        const project = await tx.project.update({
          where: { id },
          data: {
            ...(input.propertyId !== undefined
              ? { propertyId: input.propertyId }
              : {}),
            ...(input.code !== undefined ? { code: input.code } : {}),
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.description !== undefined
              ? { description: input.description }
              : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.priority !== undefined
              ? { priority: input.priority }
              : {}),
            ...(input.startDate !== undefined
              ? {
                  startDate: input.startDate ? new Date(input.startDate) : null,
                }
              : {}),
            ...(input.dueDate !== undefined
              ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
              : {}),
            ...(input.budget !== undefined ? { budget: input.budget } : {}),
            ...(input.managerEmployeeId !== undefined
              ? { managerEmployeeId: input.managerEmployeeId }
              : {}),
            ...(input.color !== undefined ? { color: input.color } : {}),
            ...(input.estimatedCost !== undefined
              ? { estimatedCost: input.estimatedCost }
              : {}),
            ...(input.actualCost !== undefined
              ? { actualCost: input.actualCost }
              : {}),
            ...(input.currency !== undefined
              ? { currency: input.currency }
              : {}),
            ...(isCompleting
              ? {
                  completedAt: new Date(),
                  completedByMembershipId: membershipId ?? null,
                }
              : {}),
            ...(isReopening
              ? { completedAt: null, completedByMembershipId: null }
              : {}),
          },
          include: PROJECT_SUMMARY_INCLUDE,
        });

        if (input.managerEmployeeId) {
          await this.syncManagerMember(tx, id, input.managerEmployeeId);
        }

        if (input.teamEmployeeIds) {
          await this.syncTeamMembers(tx, tenantId, id, input.teamEmployeeIds, {
            managerEmployeeId:
              input.managerEmployeeId ?? existing.managerEmployeeId,
          });
        }

        return project;
      },
    );

    return this.projectToSummary(updated as ProjectSummaryRow);
  }

  async deleteProject(tenantId: string, id: string) {
    await this.requireProject(tenantId, id);
    await this.prisma.project.delete({ where: { id } });
    return { success: true };
  }

  async listTasks(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      projectId?: string;
      status?: string;
      priority?: string;
      assigneeEmployeeId?: string;
      assigneeEmployeeIds?: string[];
      milestoneId?: string;
      dateFrom?: string;
      dateTo?: string;
      mine?: boolean;
    },
    userId?: string,
  ) {
    let assigneeEmployeeId = query.assigneeEmployeeId;
    let assigneeEmployeeIds = query.assigneeEmployeeIds;
    let currentEmployeeId: string | null = null;
    if (userId) {
      currentEmployeeId = await this.getEmployeeIdForUser(tenantId, userId);
    }
    if (query.mine && userId) {
      assigneeEmployeeId = currentEmployeeId ?? undefined;
      assigneeEmployeeIds = currentEmployeeId ? [currentEmployeeId] : undefined;
    }

    const taskDateFilter = buildTaskDateRangeFilter(
      query.dateFrom,
      query.dateTo,
    );

    const where: Prisma.ProjectTaskWhereInput = {
      tenantId,
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.priority ? { priority: query.priority as never } : {}),
      ...(assigneeEmployeeIds?.length
        ? { assignees: { some: { employeeId: { in: assigneeEmployeeIds } } } }
        : assigneeEmployeeId
          ? { assignees: { some: { employeeId: assigneeEmployeeId } } }
          : {}),
      ...(query.milestoneId ? { milestoneId: query.milestoneId } : {}),
      ...(taskDateFilter ?? {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.projectTask.count({ where }),
      this.prisma.projectTask.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [
          { sortOrder: 'asc' },
          { dueDate: 'asc' },
          { createdAt: 'desc' },
        ],
        include: TASK_DTO_INCLUDE,
      }),
    ]);

    return {
      data: rows.map((row) => this.taskToDto(row, { currentEmployeeId })),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getTaskBoard(
    tenantId: string,
    query?: {
      projectId?: string;
      dateFrom?: string;
      dateTo?: string;
      limit?: number;
    },
    userId?: string,
  ) {
    const currentEmployeeId = userId
      ? await this.getEmployeeIdForUser(tenantId, userId)
      : null;
    const taskDateFilter = buildTaskDateRangeFilter(
      query?.dateFrom,
      query?.dateTo,
    );
    const columnLimit = query?.limit ?? 20;
    const where: Prisma.ProjectTaskWhereInput = {
      tenantId,
      ...(query?.projectId ? { projectId: query.projectId } : {}),
      ...(taskDateFilter ?? {}),
    };

    const columns = PROJECT_TASK_STATUSES.filter(
      (s) => s.value !== 'cancelled',
    );

    return Promise.all(
      columns.map(async (column) => {
        const columnWhere: Prisma.ProjectTaskWhereInput = {
          ...where,
          status: column.value,
        };
        const [total, tasks] = await Promise.all([
          this.prisma.projectTask.count({ where: columnWhere }),
          this.prisma.projectTask.findMany({
            where: columnWhere,
            orderBy: [{ sortOrder: 'asc' }, { dueDate: 'asc' }],
            take: columnLimit,
            include: TASK_DTO_INCLUDE,
          }),
        ]);

        return {
          status: column.value,
          label: column.label,
          tasks: tasks.map((task) =>
            this.taskToDto(task, { currentEmployeeId }),
          ),
          total,
          hasMore: total > tasks.length,
        };
      }),
    );
  }

  async getTask(tenantId: string, id: string) {
    const task = await this.requireTask(tenantId, id);
    const comments = await this.prisma.projectTaskComment.findMany({
      where: { taskId: id },
      orderBy: { createdAt: 'asc' },
      include: {
        author: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    return {
      ...this.taskToDto(task),
      comments: comments.map((comment) => ({
        id: comment.id,
        taskId: comment.taskId,
        body: comment.body,
        authorName: comment.author?.user
          ? `${comment.author.user.firstName ?? ''} ${comment.author.user.lastName ?? ''}`.trim()
          : null,
        createdAt: comment.createdAt.toISOString(),
      })),
    };
  }

  async createTask(
    tenantId: string,
    input: CreateProjectTaskInput,
    membershipId?: string,
  ) {
    await this.requireProject(tenantId, input.projectId);
    const milestoneCount = await this.prisma.projectMilestone.count({
      where: { projectId: input.projectId },
    });
    if (milestoneCount > 0 && !input.milestoneId) {
      throw new BadRequestException('Tasks must be tied to a milestone');
    }
    if (input.milestoneId) {
      await this.requireMilestone(input.projectId, input.milestoneId);
    }
    const assigneeEmployeeIds = this.resolveAssigneeEmployeeIds(input);
    await this.requireActiveTeamEmployees(
      tenantId,
      input.projectId,
      assigneeEmployeeIds,
    );

    const created = await this.prisma.$transaction(
      async (tx): Promise<ProjectTaskRow> => {
        const task = await tx.projectTask.create({
          data: {
            tenantId,
            projectId: input.projectId,
            milestoneId: input.milestoneId,
            title: input.title,
            description: input.description,
            status: input.status ?? 'todo',
            priority: input.priority ?? 'medium',
            startDate: input.startDate ? new Date(input.startDate) : undefined,
            dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
            sortOrder: input.sortOrder ?? 0,
            estimatedHours: input.estimatedHours,
            createdByMembershipId: membershipId,
            ...(input.status === 'done'
              ? {
                  completedAt: new Date(),
                  completedByMembershipId: membershipId ?? null,
                }
              : {}),
          },
        });

        if (assigneeEmployeeIds.length) {
          await tx.projectTaskAssignee.createMany({
            data: assigneeEmployeeIds.map((employeeId) => ({
              taskId: task.id,
              employeeId,
            })),
          });
        }

        return tx.projectTask.findUniqueOrThrow({
          where: { id: task.id },
          include: TASK_DTO_INCLUDE,
        });
      },
    );

    await this.syncProgressCascade(input.projectId, {
      completedByMembershipId:
        input.status === 'done' ? (membershipId ?? null) : undefined,
    });

    return this.taskToDto(created as ProjectTaskRow);
  }

  async completeTask(
    tenantId: string,
    id: string,
    userId?: string,
    membershipId?: string,
  ) {
    return this.updateTaskStatus(tenantId, id, 'done', {
      userId,
      membershipId,
      requireAssignee: true,
    });
  }

  async updateTaskStatus(
    tenantId: string,
    id: string,
    status: string,
    options?: {
      userId?: string;
      membershipId?: string;
      requireAssignee?: boolean;
    },
  ) {
    const task = await this.requireTask(tenantId, id);

    if (options?.requireAssignee) {
      const employeeId = options.userId
        ? await this.getEmployeeIdForUser(tenantId, options.userId)
        : null;
      const isAssignee =
        employeeId != null &&
        task.assignees.some((assignee) => assignee.employeeId === employeeId);

      if (!isAssignee) {
        throw new BadRequestException(
          'Only an assigned team member can update this task status',
        );
      }
    }

    if (task.status === status) {
      const currentEmployeeId = options?.userId
        ? await this.getEmployeeIdForUser(tenantId, options.userId)
        : null;
      return this.taskToDto(task, { currentEmployeeId });
    }

    const isDone = status === 'done';

    const updated = await this.prisma.projectTask.update({
      where: { id },
      data: {
        status: status as never,
        ...(isDone
          ? {
              completedAt: new Date(),
              completedByMembershipId: options?.membershipId ?? null,
            }
          : {
              completedAt: null,
              completedByMembershipId: null,
            }),
      },
      include: TASK_DTO_INCLUDE,
    });

    await this.syncProgressCascade(task.projectId, {
      completedByMembershipId: isDone
        ? (options?.membershipId ?? null)
        : undefined,
    });

    const currentEmployeeId = options?.userId
      ? await this.getEmployeeIdForUser(tenantId, options.userId)
      : null;

    return this.taskToDto(updated, { currentEmployeeId });
  }

  async updateTask(
    tenantId: string,
    id: string,
    input: UpdateProjectTaskInput,
    membershipId?: string,
  ) {
    const existing = await this.requireTask(tenantId, id);
    if (input.milestoneId) {
      await this.requireMilestone(existing.projectId, input.milestoneId);
    }
    const assigneeEmployeeIds =
      input.assigneeEmployeeIds !== undefined ||
      input.assigneeEmployeeId !== undefined
        ? this.resolveAssigneeEmployeeIds(input)
        : undefined;
    if (assigneeEmployeeIds) {
      await this.requireActiveTeamEmployees(
        tenantId,
        existing.projectId,
        assigneeEmployeeIds,
      );
    }

    const updated = await this.prisma.$transaction(
      async (tx): Promise<ProjectTaskRow> => {
        const task = await tx.projectTask.update({
          where: { id },
          data: {
            ...(input.milestoneId !== undefined
              ? { milestoneId: input.milestoneId }
              : {}),
            ...(input.title !== undefined ? { title: input.title } : {}),
            ...(input.description !== undefined
              ? { description: input.description }
              : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
            ...(input.priority !== undefined
              ? { priority: input.priority }
              : {}),
            ...(input.startDate !== undefined
              ? {
                  startDate: input.startDate ? new Date(input.startDate) : null,
                }
              : {}),
            ...(input.dueDate !== undefined
              ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
              : {}),
            ...(input.sortOrder !== undefined
              ? { sortOrder: input.sortOrder }
              : {}),
            ...(input.estimatedHours !== undefined
              ? { estimatedHours: input.estimatedHours }
              : {}),
            ...(input.status === 'done'
              ? {
                  completedAt: new Date(),
                  completedByMembershipId: membershipId ?? null,
                }
              : input.status !== undefined
                ? { completedAt: null, completedByMembershipId: null }
                : {}),
          },
        });

        if (assigneeEmployeeIds !== undefined) {
          await tx.projectTaskAssignee.deleteMany({ where: { taskId: id } });
          if (assigneeEmployeeIds.length) {
            await tx.projectTaskAssignee.createMany({
              data: assigneeEmployeeIds.map((employeeId) => ({
                taskId: id,
                employeeId,
              })),
            });
          }
        }

        return tx.projectTask.findUniqueOrThrow({
          where: { id: task.id },
          include: TASK_DTO_INCLUDE,
        });
      },
    );

    await this.syncProgressCascade(existing.projectId, {
      completedByMembershipId:
        input.status === 'done' ? (membershipId ?? null) : undefined,
    });

    return this.taskToDto(updated as ProjectTaskRow);
  }

  async deleteTask(tenantId: string, id: string) {
    const task = await this.requireTask(tenantId, id);
    await this.prisma.projectTask.delete({ where: { id } });
    await this.syncProgressCascade(task.projectId);
    return { success: true };
  }

  async addTaskComment(
    tenantId: string,
    taskId: string,
    input: CreateProjectTaskCommentInput,
    membershipId?: string,
  ) {
    await this.requireTask(tenantId, taskId);
    const comment = await this.prisma.projectTaskComment.create({
      data: {
        taskId,
        body: input.body,
        authorMembershipId: membershipId,
      },
      include: {
        author: {
          include: { user: { select: { firstName: true, lastName: true } } },
        },
      },
    });

    return {
      id: comment.id,
      taskId: comment.taskId,
      body: comment.body,
      authorName: comment.author?.user
        ? `${comment.author.user.firstName ?? ''} ${comment.author.user.lastName ?? ''}`.trim()
        : null,
      createdAt: comment.createdAt.toISOString(),
    };
  }

  async listMilestones(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      projectId?: string;
      status?: string;
      dateFrom?: string;
      dateTo?: string;
    },
  ) {
    const milestoneDateFilter = buildMilestoneDateRangeFilter(
      query.dateFrom,
      query.dateTo,
    );
    const where: Prisma.ProjectMilestoneWhereInput = {
      project: { tenantId },
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
      ...(milestoneDateFilter ?? {}),
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.projectMilestone.count({ where }),
      this.prisma.projectMilestone.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ sortOrder: 'asc' }, { dueDate: 'asc' }],
        include: MILESTONE_DTO_INCLUDE,
      }),
    ]);

    return {
      data: rows.map((row) => this.milestoneToDto(row)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getMilestonesOverview(
    tenantId: string,
    query?: { projectId?: string; dateFrom?: string; dateTo?: string },
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const milestoneDateFilter = buildMilestoneDateRangeFilter(
      query?.dateFrom,
      query?.dateTo,
    );
    const baseWhere: Prisma.ProjectMilestoneWhereInput = {
      project: { tenantId },
      ...(query?.projectId ? { projectId: query.projectId } : {}),
      ...(milestoneDateFilter ?? {}),
    };

    const [total, pending, completed, overdue] = await Promise.all([
      this.prisma.projectMilestone.count({ where: baseWhere }),
      this.prisma.projectMilestone.count({
        where: { ...baseWhere, status: 'pending' },
      }),
      this.prisma.projectMilestone.count({
        where: { ...baseWhere, status: 'completed' },
      }),
      this.prisma.projectMilestone.count({
        where: {
          ...baseWhere,
          status: 'pending',
          dueDate: { lt: today },
        },
      }),
    ]);

    return { total, pending, completed, overdue };
  }

  async getMilestone(tenantId: string, id: string, userId?: string) {
    const currentEmployeeId = userId
      ? await this.getEmployeeIdForUser(tenantId, userId)
      : null;

    const milestone = await this.prisma.projectMilestone.findFirst({
      where: { id, project: { tenantId } },
      include: MILESTONE_DTO_INCLUDE,
    });
    if (!milestone) {
      throw new NotFoundException('Milestone not found');
    }

    const tasks = await this.prisma.projectTask.findMany({
      where: {
        tenantId,
        milestoneId: id,
        status: { not: 'cancelled' },
      },
      orderBy: [
        { sortOrder: 'asc' },
        { dueDate: 'asc' },
        { createdAt: 'desc' },
      ],
      include: TASK_DTO_INCLUDE,
    });

    return {
      ...this.milestoneToDto(milestone),
      tasks: tasks.map((task) => this.taskToDto(task, { currentEmployeeId })),
    };
  }

  async createMilestone(tenantId: string, input: CreateProjectMilestoneInput) {
    await this.requireProject(tenantId, input.projectId);
    const created = await this.prisma.projectMilestone.create({
      data: {
        projectId: input.projectId,
        name: input.name,
        description: input.description,
        dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
        sortOrder: input.sortOrder ?? 0,
      },
      include: MILESTONE_DTO_INCLUDE,
    });
    await this.syncProgressCascade(input.projectId);
    return this.milestoneToDto(created);
  }

  async updateMilestone(
    tenantId: string,
    id: string,
    input: UpdateProjectMilestoneInput,
  ) {
    const milestone = await this.requireMilestoneByTenant(tenantId, id);
    const updated = await this.prisma.projectMilestone.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.dueDate !== undefined
          ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
          : {}),
        ...(input.sortOrder !== undefined
          ? { sortOrder: input.sortOrder }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.status === 'completed'
          ? { completedAt: new Date() }
          : input.status !== undefined
            ? { completedAt: null }
            : {}),
      },
      include: MILESTONE_DTO_INCLUDE,
    });
    return this.milestoneToDto(updated);
  }

  async deleteMilestone(tenantId: string, id: string) {
    const milestone = await this.requireMilestoneByTenant(tenantId, id);
    await this.prisma.projectMilestone.delete({ where: { id } });
    await this.syncProgressCascade(milestone.projectId);
    return { success: true };
  }

  async listMembers(tenantId: string, projectId: string) {
    await this.requireProject(tenantId, projectId);
    const members = await this.prisma.projectMember.findMany({
      where: { projectId },
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
      include: PROJECT_MEMBER_INCLUDE,
    });
    return members.map((m) => this.memberToDto(m));
  }

  async addMember(tenantId: string, input: CreateProjectMemberInput) {
    const project = await this.requireProject(tenantId, input.projectId);
    if (!input.employeeId && !input.membershipId) {
      throw new BadRequestException('Employee or membership is required');
    }
    if (input.employeeId) {
      await this.requireEmployee(tenantId, input.employeeId);
    }

    const existing = await this.prisma.projectMember.findFirst({
      where: {
        projectId: project.id,
        ...(input.employeeId
          ? { employeeId: input.employeeId }
          : { membershipId: input.membershipId }),
      },
      include: PROJECT_MEMBER_INCLUDE,
    });
    if (existing?.status === 'active') {
      throw new ConflictException('This person is already on the project team');
    }
    if (existing) {
      const reengaged = await this.prisma.projectMember.update({
        where: { id: existing.id },
        data: {
          status: 'active',
          disengagedAt: null,
          role: input.role ?? existing.role,
        },
        include: PROJECT_MEMBER_INCLUDE,
      });
      return this.memberToDto(reengaged);
    }

    const created = await this.prisma.projectMember.create({
      data: {
        projectId: input.projectId,
        employeeId: input.employeeId,
        membershipId: input.membershipId,
        role: input.role ?? 'member',
        status: 'active',
      },
      include: PROJECT_MEMBER_INCLUDE,
    });
    return this.memberToDto(created);
  }

  async updateMember(
    tenantId: string,
    id: string,
    input: UpdateProjectMemberInput,
  ) {
    const member = await this.requireMemberByTenant(tenantId, id);
    const project = await this.requireProject(tenantId, member.projectId);

    if (input.status === 'disengaged') {
      if (
        project.managerEmployeeId &&
        member.employeeId &&
        member.employeeId === project.managerEmployeeId
      ) {
        throw new ForbiddenException(
          'Assign a new project manager before disengaging this person',
        );
      }
      if (member.role === 'owner') {
        const otherOwners = await this.prisma.projectMember.count({
          where: {
            projectId: member.projectId,
            status: 'active',
            role: 'owner',
            id: { not: member.id },
          },
        });
        if (otherOwners === 0) {
          throw new ForbiddenException(
            'Cannot disengage the only project owner',
          );
        }
      }
    }

    const updated = await this.prisma.projectMember.update({
      where: { id: member.id },
      data: {
        ...(input.role ? { role: input.role } : {}),
        ...(input.status
          ? {
              status: input.status,
              disengagedAt: input.status === 'disengaged' ? new Date() : null,
            }
          : {}),
      },
      include: PROJECT_MEMBER_INCLUDE,
    });
    return this.memberToDto(updated);
  }

  async removeMember(tenantId: string, id: string) {
    return this.updateMember(tenantId, id, { status: 'disengaged' });
  }

  async getSchedule(tenantId: string, projectId: string) {
    const project = await this.requireProject(tenantId, projectId);
    const [milestones, tasks] = await Promise.all([
      this.prisma.projectMilestone.findMany({
        where: { projectId },
        orderBy: [{ sortOrder: 'asc' }, { dueDate: 'asc' }],
        select: {
          id: true,
          name: true,
          dueDate: true,
          status: true,
          progressPercent: true,
        },
      }),
      this.prisma.projectTask.findMany({
        where: { projectId, status: { not: 'cancelled' } },
        orderBy: [
          { startDate: 'asc' },
          { dueDate: 'asc' },
          { sortOrder: 'asc' },
        ],
        take: 200,
        select: {
          id: true,
          title: true,
          startDate: true,
          dueDate: true,
          status: true,
          milestoneId: true,
          milestone: { select: { name: true } },
        },
      }),
    ]);

    return {
      projectId: project.id,
      name: project.name,
      startDate: formatDate(project.startDate),
      dueDate: formatDate(project.dueDate),
      milestones: milestones.map((milestone) => ({
        id: milestone.id,
        name: milestone.name,
        dueDate: formatDate(milestone.dueDate),
        status: milestone.status,
        progressPercent: milestone.progressPercent,
      })),
      tasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        startDate: formatDate(task.startDate),
        dueDate: formatDate(task.dueDate),
        status: task.status,
        milestoneId: task.milestoneId,
        milestoneName: task.milestone?.name ?? null,
      })),
    };
  }

  async listProjectOptions(tenantId: string) {
    const projects = await this.prisma.project.findMany({
      where: { tenantId, status: { not: 'cancelled' } },
      orderBy: { name: 'asc' },
      take: 200,
      select: { id: true, name: true, code: true, status: true },
    });
    return projects;
  }

  async listEmployeeOptions(tenantId: string) {
    const employees = await this.prisma.hrEmployee.findMany({
      where: { tenantId, deletedAt: null, status: 'active' },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
      take: 200,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeNumber: true,
        jobTitle: true,
      },
    });
    return employees.map((e) => ({
      id: e.id,
      label: `${e.firstName} ${e.lastName}`.trim(),
      employeeNumber: e.employeeNumber,
      jobTitle: e.jobTitle,
    }));
  }

  private async syncManagerMember(
    tx: Prisma.TransactionClient,
    projectId: string,
    managerEmployeeId: string,
  ) {
    const existing = await tx.projectMember.findFirst({
      where: { projectId, employeeId: managerEmployeeId },
    });

    if (existing) {
      await tx.projectMember.update({
        where: { id: existing.id },
        data: { role: 'manager', status: 'active', disengagedAt: null },
      });
      return;
    }

    await tx.projectMember.create({
      data: {
        projectId,
        employeeId: managerEmployeeId,
        role: 'manager',
      },
    });
  }

  private async syncTeamMembers(
    tx: Prisma.TransactionClient,
    tenantId: string,
    projectId: string,
    teamEmployeeIds: string[],
    options?: { managerEmployeeId?: string | null },
  ) {
    const uniqueIds = [...new Set(teamEmployeeIds)];
    for (const employeeId of uniqueIds) {
      if (
        options?.managerEmployeeId &&
        employeeId === options.managerEmployeeId
      ) {
        continue;
      }

      const employee = await tx.hrEmployee.findFirst({
        where: { id: employeeId, tenantId, deletedAt: null },
      });
      if (!employee) continue;

      const existing = await tx.projectMember.findFirst({
        where: { projectId, employeeId },
      });
      if (existing) {
        if (existing.status === 'disengaged') {
          await tx.projectMember.update({
            where: { id: existing.id },
            data: { status: 'active', disengagedAt: null },
          });
        }
        continue;
      }

      await tx.projectMember.create({
        data: {
          projectId,
          employeeId,
          role: 'member',
        },
      });
    }
  }

  private projectToSummary(row: ProjectSummaryRow) {
    const completedTaskCount = row.tasks.length;
    const taskCount = row._count.tasks;
    const progressPercent = computeProgressPercent(
      completedTaskCount,
      taskCount,
    );

    return {
      id: row.id,
      code: row.code,
      name: row.name,
      status: row.status,
      priority: row.priority,
      propertyId: row.propertyId,
      propertyName: row.property?.name ?? null,
      startDate: formatDate(row.startDate),
      dueDate: formatDate(row.dueDate),
      progressPercent,
      color: row.color,
      managerEmployeeId: row.managerEmployeeId,
      managerName: employeeName(row.manager),
      estimatedCost: row.estimatedCost ? Number(row.estimatedCost) : null,
      actualCost: row.actualCost ? Number(row.actualCost) : null,
      currency: row.currency,
      taskCount,
      completedTaskCount,
      memberCount: row._count.members,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private async syncProgressCascade(
    projectId: string,
    options?: { completedByMembershipId?: string | null },
  ) {
    const milestones = await this.prisma.projectMilestone.findMany({
      where: { projectId },
      select: { id: true },
    });

    const progressBuckets: number[] = [];

    for (const milestone of milestones) {
      const [total, done] = await Promise.all([
        this.prisma.projectTask.count({
          where: { milestoneId: milestone.id, status: { not: 'cancelled' } },
        }),
        this.prisma.projectTask.count({
          where: { milestoneId: milestone.id, status: 'done' },
        }),
      ]);

      const progressPercent = computeProgressPercent(done, total);

      await this.prisma.projectMilestone.update({
        where: { id: milestone.id },
        data: {
          progressPercent,
          ...(total > 0 && done === total
            ? { status: 'completed', completedAt: new Date() }
            : total > 0
              ? { status: 'pending', completedAt: null }
              : {}),
        },
      });

      if (total > 0) {
        progressBuckets.push(progressPercent);
      }
    }

    const [unassignedTotal, unassignedDone] = await Promise.all([
      this.prisma.projectTask.count({
        where: { projectId, milestoneId: null, status: { not: 'cancelled' } },
      }),
      this.prisma.projectTask.count({
        where: { projectId, milestoneId: null, status: 'done' },
      }),
    ]);

    if (unassignedTotal > 0) {
      progressBuckets.push(
        computeProgressPercent(unassignedDone, unassignedTotal),
      );
    }

    let projectProgress = 0;
    if (progressBuckets.length > 0) {
      projectProgress = Math.round(
        progressBuckets.reduce((sum, value) => sum + value, 0) /
          progressBuckets.length,
      );
    } else {
      const [total, done] = await Promise.all([
        this.prisma.projectTask.count({
          where: { projectId, status: { not: 'cancelled' } },
        }),
        this.prisma.projectTask.count({
          where: { projectId, status: 'done' },
        }),
      ]);
      projectProgress = computeProgressPercent(done, total);
    }

    const [project, taskCount, milestoneCount] = await Promise.all([
      this.prisma.project.findUnique({
        where: { id: projectId },
        select: { status: true },
      }),
      this.prisma.projectTask.count({
        where: { projectId, status: { not: 'cancelled' } },
      }),
      this.prisma.projectMilestone.count({ where: { projectId } }),
    ]);

    const hasWork = taskCount > 0 || milestoneCount > 0;
    const projectUpdate: Prisma.ProjectUncheckedUpdateInput = {
      progressPercent: projectProgress,
    };

    if (project && !['cancelled', 'on_hold'].includes(project.status)) {
      if (projectProgress >= 100 && taskCount > 0) {
        if (project.status !== 'completed') {
          projectUpdate.status = 'completed';
          projectUpdate.completedAt = new Date();
          if (options?.completedByMembershipId) {
            projectUpdate.completedByMembershipId =
              options.completedByMembershipId;
          }
        }
      } else if (project.status === 'completed' && projectProgress < 100) {
        projectUpdate.status = 'active';
        projectUpdate.completedAt = null;
        projectUpdate.completedByMembershipId = null;
      } else if (project.status === 'planning' && hasWork) {
        projectUpdate.status = 'active';
      }
    }

    await this.prisma.project.update({
      where: { id: projectId },
      data: projectUpdate,
    });
  }

  private async getEmployeeIdForUser(tenantId: string, userId: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId, deletedAt: null },
      select: { id: true },
    });
    return employee?.id ?? null;
  }

  private resolveAssigneeEmployeeIds(input: {
    assigneeEmployeeId?: string;
    assigneeEmployeeIds?: string[];
  }) {
    if (input.assigneeEmployeeIds) {
      return [...new Set(input.assigneeEmployeeIds)];
    }
    if (input.assigneeEmployeeId) {
      return [input.assigneeEmployeeId];
    }
    return [];
  }

  private taskDtoOptions(
    row: {
      assignees?: Array<{ employeeId: string }>;
      status: string;
    },
    currentEmployeeId: string | null,
  ) {
    const isAssignee =
      currentEmployeeId != null &&
      (row.assignees ?? []).some(
        (assignee) => assignee.employeeId === currentEmployeeId,
      );

    return {
      canUpdateStatus: isAssignee && row.status !== 'cancelled',
    };
  }

  private taskToDto(
    row: {
      id: string;
      projectId: string;
      milestoneId: string | null;
      title: string;
      description: string | null;
      status: string;
      priority: string;
      startDate: Date | null;
      dueDate: Date | null;
      sortOrder: number;
      estimatedHours: { toString(): string } | null;
      completedAt: Date | null;
      createdAt: Date;
      project?: { name: string };
      assignees?: Array<{
        employeeId: string;
        employee: { firstName: string; lastName: string };
      }>;
      milestone?: { name: string } | null;
      createdBy?: {
        user: { firstName: string | null; lastName: string | null };
      } | null;
      completedBy?: {
        user: { firstName: string | null; lastName: string | null };
      } | null;
      _count?: { comments: number };
    },
    options?: { currentEmployeeId?: string | null },
  ) {
    const assigneeNames = (row.assignees ?? [])
      .map((assignee) => employeeName(assignee.employee))
      .filter((name): name is string => Boolean(name));

    const dtoOptions = this.taskDtoOptions(
      row,
      options?.currentEmployeeId ?? null,
    );

    return {
      id: row.id,
      projectId: row.projectId,
      projectName: row.project?.name,
      milestoneId: row.milestoneId,
      milestoneName: row.milestone?.name ?? null,
      title: row.title,
      description: row.description,
      status: row.status,
      priority: row.priority,
      assigneeEmployeeIds: (row.assignees ?? []).map(
        (assignee) => assignee.employeeId,
      ),
      assigneeNames,
      assignedByName: membershipUserName(row.createdBy),
      startDate: formatDate(row.startDate),
      dueDate: formatDate(row.dueDate),
      sortOrder: row.sortOrder,
      estimatedHours: row.estimatedHours ? Number(row.estimatedHours) : null,
      completedAt: formatDateTime(row.completedAt),
      completedByName: membershipUserName(row.completedBy),
      commentCount: row._count?.comments,
      canUpdateStatus: dtoOptions.canUpdateStatus,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private milestoneToDto(row: {
    id: string;
    projectId: string;
    name: string;
    description: string | null;
    dueDate: Date | null;
    status: string;
    progressPercent: number;
    sortOrder: number;
    completedAt: Date | null;
    project?: { name: string };
    _count?: { tasks: number };
    tasks?: { id: string }[];
  }) {
    const taskCount = row._count?.tasks;
    const completedTaskCount = row.tasks?.length;

    return {
      id: row.id,
      projectId: row.projectId,
      projectName: row.project?.name,
      name: row.name,
      description: row.description,
      dueDate: formatDate(row.dueDate),
      status: row.status,
      sortOrder: row.sortOrder,
      completedAt: formatDateTime(row.completedAt),
      progressPercent: row.progressPercent,
      taskCount,
      completedTaskCount,
    };
  }

  private memberToDto(row: {
    id: string;
    projectId: string;
    employeeId: string | null;
    membershipId: string | null;
    role: string;
    status: string;
    disengagedAt: Date | null;
    employee?: {
      firstName: string;
      lastName: string;
      employeeNumber: string | null;
      jobTitle: string | null;
      documents?: Array<{ filePath: string }>;
    } | null;
  }) {
    return {
      id: row.id,
      projectId: row.projectId,
      employeeId: row.employeeId,
      membershipId: row.membershipId,
      role: row.role,
      status: row.status,
      disengagedAt: formatDateTime(row.disengagedAt),
      employeeName: employeeName(row.employee),
      employeeNumber: row.employee?.employeeNumber ?? null,
      jobTitle: row.employee?.jobTitle ?? null,
      employeePhotoUrl: this.employeePhotoUrl(row.employee?.documents),
    };
  }

  private async requireProject(tenantId: string, id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, tenantId },
      include: {
        property: { select: { name: true } },
        manager: { select: { firstName: true, lastName: true } },
        completedBy: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  private async requireTask(tenantId: string, id: string) {
    const task = await this.prisma.projectTask.findFirst({
      where: { id, tenantId },
      include: TASK_DTO_INCLUDE,
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  private async requireProperty(tenantId: string, id: string) {
    const property = await this.prisma.property.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  private async requireActiveTeamEmployees(
    tenantId: string,
    projectId: string,
    employeeIds: string[],
  ) {
    if (!employeeIds.length) {
      return;
    }
    for (const employeeId of employeeIds) {
      await this.requireEmployee(tenantId, employeeId);
    }
    const members = await this.prisma.projectMember.findMany({
      where: {
        projectId,
        status: 'active',
        employeeId: { in: employeeIds },
      },
      select: { employeeId: true },
    });
    const activeIds = new Set(
      members.map((member) => member.employeeId).filter(Boolean),
    );
    if (employeeIds.some((employeeId) => !activeIds.has(employeeId))) {
      throw new BadRequestException(
        'Assignees must be active members of this project',
      );
    }
  }

  private async requireEmployee(tenantId: string, id: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  private async requireMilestone(projectId: string, id: string) {
    const milestone = await this.prisma.projectMilestone.findFirst({
      where: { id, projectId },
    });
    if (!milestone) throw new NotFoundException('Milestone not found');
    return milestone;
  }

  private async requireMilestoneByTenant(tenantId: string, id: string) {
    const milestone = await this.prisma.projectMilestone.findFirst({
      where: { id, project: { tenantId } },
    });
    if (!milestone) throw new NotFoundException('Milestone not found');
    return milestone;
  }

  private async requireMemberByTenant(tenantId: string, id: string) {
    const member = await this.prisma.projectMember.findFirst({
      where: { id, project: { tenantId } },
    });
    if (!member) throw new NotFoundException('Project member not found');
    return member;
  }
}
