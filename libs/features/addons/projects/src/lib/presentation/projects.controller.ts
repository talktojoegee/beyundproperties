import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  createProjectMemberSchema,
  createProjectMilestoneSchema,
  createProjectSchema,
  createProjectTaskCommentSchema,
  createProjectTaskSchema,
  listProjectBoardSchema,
  listProjectMilestonesSchema,
  listProjectsSchema,
  listProjectTasksSchema,
  projectMilestonesOverviewSchema,
  projectsOverviewSchema,
  updateProjectMemberSchema,
  updateProjectMilestoneSchema,
  updateProjectSchema,
  updateProjectTaskSchema,
  updateProjectTaskStatusSchema,
} from '@saas/validation';
import { ProjectsService } from '../application/projects.service';
import { PROJECTS_PERMISSIONS } from '../projects.addon';

@Controller('projects')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROJECTS)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get('overview')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  overview(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    return this.projects.getOverview(
      tenant.tenantId!,
      user.userId,
      projectsOverviewSchema.parse(query),
    );
  }

  @Get()
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  listProjects(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    return this.projects.listProjects(
      tenant.tenantId!,
      listProjectsSchema.parse(query),
      user.userId,
      user.membershipId,
    );
  }

  @Post()
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  createProject(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createProjectSchema)) body: ReturnType<typeof createProjectSchema.parse>,
  ) {
    return this.projects.createProject(tenant.tenantId!, body, user.membershipId);
  }

  @Get('options/projects')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  projectOptions(@CurrentTenant() tenant: TenantContextData) {
    return this.projects.listProjectOptions(tenant.tenantId!);
  }

  @Get('options/employees')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  employeeOptions(@CurrentTenant() tenant: TenantContextData) {
    return this.projects.listEmployeeOptions(tenant.tenantId!);
  }

  @Get('tasks')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  listTasks(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    return this.projects.listTasks(
      tenant.tenantId!,
      listProjectTasksSchema.parse(query),
      user.userId,
    );
  }

  @Get('tasks/board')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  taskBoard(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listProjectBoardSchema.parse(query);
    return this.projects.getTaskBoard(
      tenant.tenantId!,
      parsed,
      user.userId,
    );
  }

  @Post('tasks')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  createTask(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createProjectTaskSchema)) body: ReturnType<typeof createProjectTaskSchema.parse>,
  ) {
    return this.projects.createTask(tenant.tenantId!, body, user.membershipId);
  }

  @Get('tasks/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  getTask(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.getTask(tenant.tenantId!, id);
  }

  @Post('tasks/:id/complete')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  completeTask(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.completeTask(
      tenant.tenantId!,
      id,
      user.userId,
      user.membershipId,
    );
  }

  @Patch('tasks/:id/status')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  updateTaskStatus(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateProjectTaskStatusSchema))
    body: ReturnType<typeof updateProjectTaskStatusSchema.parse>,
  ) {
    return this.projects.updateTaskStatus(
      tenant.tenantId!,
      id,
      body.status,
      {
        userId: user.userId,
        membershipId: user.membershipId,
        requireAssignee: true,
      },
    );
  }

  @Patch('tasks/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  updateTask(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateProjectTaskSchema)) body: ReturnType<typeof updateProjectTaskSchema.parse>,
  ) {
    return this.projects.updateTask(
      tenant.tenantId!,
      id,
      body,
      user.membershipId,
    );
  }

  @Delete('tasks/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  deleteTask(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.deleteTask(tenant.tenantId!, id);
  }

  @Post('tasks/:id/comments')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  addTaskComment(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(createProjectTaskCommentSchema))
    body: ReturnType<typeof createProjectTaskCommentSchema.parse>,
  ) {
    return this.projects.addTaskComment(
      tenant.tenantId!,
      id,
      body,
      user.membershipId,
    );
  }

  @Get('milestones/overview')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  milestonesOverview(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.projects.getMilestonesOverview(
      tenant.tenantId!,
      projectMilestonesOverviewSchema.parse(query),
    );
  }

  @Get('milestones')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  listMilestones(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.projects.listMilestones(
      tenant.tenantId!,
      listProjectMilestonesSchema.parse(query),
    );
  }

  @Get('milestones/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  getMilestone(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.getMilestone(tenant.tenantId!, id, user.userId);
  }

  @Post('milestones')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  createMilestone(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createProjectMilestoneSchema))
    body: ReturnType<typeof createProjectMilestoneSchema.parse>,
  ) {
    return this.projects.createMilestone(tenant.tenantId!, body);
  }

  @Patch('milestones/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  updateMilestone(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateProjectMilestoneSchema))
    body: ReturnType<typeof updateProjectMilestoneSchema.parse>,
  ) {
    return this.projects.updateMilestone(tenant.tenantId!, id, body);
  }

  @Delete('milestones/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  deleteMilestone(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.deleteMilestone(tenant.tenantId!, id);
  }

  @Get(':id')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  getProject(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.getProject(tenant.tenantId!, id, user.userId);
  }

  @Patch(':id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  updateProject(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateProjectSchema)) body: ReturnType<typeof updateProjectSchema.parse>,
  ) {
    return this.projects.updateProject(
      tenant.tenantId!,
      id,
      body,
      user.membershipId,
    );
  }

  @Delete(':id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  deleteProject(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.deleteProject(tenant.tenantId!, id);
  }

  @Get(':id/schedule')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  getSchedule(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.getSchedule(tenant.tenantId!, id);
  }

  @Get(':id/members')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  listMembers(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.listMembers(tenant.tenantId!, id);
  }

  @Post('members')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  addMember(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createProjectMemberSchema))
    body: ReturnType<typeof createProjectMemberSchema.parse>,
  ) {
    return this.projects.addMember(tenant.tenantId!, body);
  }

  @Patch('members/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  updateMember(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateProjectMemberSchema))
    body: ReturnType<typeof updateProjectMemberSchema.parse>,
  ) {
    return this.projects.updateMember(tenant.tenantId!, id, body);
  }

  @Delete('members/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  removeMember(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.projects.removeMember(tenant.tenantId!, id);
  }
}
