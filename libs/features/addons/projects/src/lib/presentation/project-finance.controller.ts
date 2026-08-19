import {
  Body,
  Controller,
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
  createProjectExpenseSchema,
  createProjectIncomeSchema,
  listProjectExpensesSchema,
  listProjectIncomesSchema,
  updateProjectExpenseSchema,
  updateProjectIncomeSchema,
} from '@saas/validation';
import { ProjectFinanceService } from '../application/project-finance.service';
import { PROJECTS_PERMISSIONS } from '../projects.addon';

@Controller('projects')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PROJECTS)
export class ProjectFinanceController {
  constructor(private readonly finance: ProjectFinanceService) {}

  @Get(':projectId/finance/summary')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  financeSummary(
    @CurrentTenant() tenant: TenantContextData,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ) {
    return this.finance.getFinanceSummary(tenant.tenantId!, projectId);
  }

  @Get(':projectId/expenses')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  listProjectExpenses(
    @CurrentTenant() tenant: TenantContextData,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: Record<string, string>,
  ) {
    return this.finance.listExpenses(tenant.tenantId!, {
      ...listProjectExpensesSchema.parse(query),
      projectId,
    });
  }

  @Post(':projectId/expenses')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  createExpense(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body(ZodBody(createProjectExpenseSchema))
    body: ReturnType<typeof createProjectExpenseSchema.parse>,
  ) {
    return this.finance.createExpense(
      tenant.tenantId!,
      projectId,
      body,
      user.membershipId,
    );
  }

  @Get(':projectId/incomes')
  @RequirePermissions(PROJECTS_PERMISSIONS.READ)
  listProjectIncomes(
    @CurrentTenant() tenant: TenantContextData,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: Record<string, string>,
  ) {
    return this.finance.listIncomes(tenant.tenantId!, {
      ...listProjectIncomesSchema.parse(query),
      projectId,
    });
  }

  @Post(':projectId/incomes')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  createIncome(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body(ZodBody(createProjectIncomeSchema))
    body: ReturnType<typeof createProjectIncomeSchema.parse>,
  ) {
    return this.finance.createIncome(
      tenant.tenantId!,
      projectId,
      body,
      user.membershipId,
    );
  }

  @Patch('expenses/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  updateExpense(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateProjectExpenseSchema))
    body: ReturnType<typeof updateProjectExpenseSchema.parse>,
  ) {
    return this.finance.updateExpense(tenant.tenantId!, id, body);
  }

  @Post('expenses/:id/approve')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  approveExpense(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finance.approveExpense(tenant.tenantId!, id);
  }

  @Post('expenses/:id/void')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  voidExpense(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finance.voidExpense(tenant.tenantId!, id);
  }

  @Patch('incomes/:id')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  updateIncome(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateProjectIncomeSchema))
    body: ReturnType<typeof updateProjectIncomeSchema.parse>,
  ) {
    return this.finance.updateIncome(tenant.tenantId!, id, body);
  }

  @Post('incomes/:id/receive')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  receiveIncome(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finance.receiveIncome(tenant.tenantId!, id);
  }

  @Post('incomes/:id/void')
  @RequirePermissions(PROJECTS_PERMISSIONS.MANAGE)
  voidIncome(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.finance.voidIncome(tenant.tenantId!, id);
  }
}
