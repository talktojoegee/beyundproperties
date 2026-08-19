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
  createPayrollRunSchema,
  createPayrollStatutoryDeductionSchema,
  createPayrollTaxBandSchema,
  createPayrollTaxReliefSchema,
  createSalaryStructureSchema,
  listPayrollPayslipsSchema,
  listPayrollRunsSchema,
  listSalaryStructuresSchema,
  listPayrollEmployeesSchema,
  simulatePayeSchema,
  updatePayrollSettingsSchema,
  updatePayrollStatutoryDeductionSchema,
  updatePayrollTaxBandSchema,
  updatePayrollTaxReliefSchema,
  updateSalaryStructureSchema,
} from '@saas/validation';
import { PayrollConfigService } from '../application/payroll-config.service';
import { PayrollGlAccountsService } from '../application/payroll-gl-accounts.service';
import { PayrollSettingsService } from '../application/payroll-settings.service';
import { PayrollService } from '../application/payroll.service';
import { SalaryStructureService } from '../application/salary-structure.service';
import { PAYROLL_PERMISSIONS } from '../payroll.addon';

@Controller('payroll')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.PAYROLL)
export class PayrollController {
  constructor(
    private readonly payroll: PayrollService,
    private readonly settings: PayrollSettingsService,
    private readonly config: PayrollConfigService,
    private readonly glAccounts: PayrollGlAccountsService,
    private readonly salaryStructures: SalaryStructureService,
  ) {}

  @Get('overview')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.payroll.getOverview(tenant.tenantId!);
  }

  @Get('settings')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  getSettings(@CurrentTenant() tenant: TenantContextData) {
    return this.settings.getSettings(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  updateSettings(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updatePayrollSettingsSchema))
    body: ReturnType<typeof updatePayrollSettingsSchema.parse>,
  ) {
    return this.settings.updateSettings(tenant.tenantId!, body);
  }

  @Get('gl-accounts')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listGlAccounts(@CurrentTenant() tenant: TenantContextData) {
    return this.glAccounts.listAccounts(tenant.tenantId!);
  }

  @Get('tax-bands')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listTaxBands(@CurrentTenant() tenant: TenantContextData) {
    return this.config.listTaxBands(tenant.tenantId!);
  }

  @Post('tax-bands')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  createTaxBand(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPayrollTaxBandSchema))
    body: ReturnType<typeof createPayrollTaxBandSchema.parse>,
  ) {
    return this.config.createTaxBand(tenant.tenantId!, body);
  }

  @Patch('tax-bands/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  updateTaxBand(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePayrollTaxBandSchema))
    body: ReturnType<typeof updatePayrollTaxBandSchema.parse>,
  ) {
    return this.config.updateTaxBand(tenant.tenantId!, id, body);
  }

  @Delete('tax-bands/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  deleteTaxBand(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.config.deleteTaxBand(tenant.tenantId!, id);
  }

  @Get('tax-reliefs')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listTaxReliefs(@CurrentTenant() tenant: TenantContextData) {
    return this.config.listTaxReliefs(tenant.tenantId!);
  }

  @Post('tax-reliefs')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  createTaxRelief(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPayrollTaxReliefSchema))
    body: ReturnType<typeof createPayrollTaxReliefSchema.parse>,
  ) {
    return this.config.createTaxRelief(tenant.tenantId!, body);
  }

  @Patch('tax-reliefs/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  updateTaxRelief(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePayrollTaxReliefSchema))
    body: ReturnType<typeof updatePayrollTaxReliefSchema.parse>,
  ) {
    return this.config.updateTaxRelief(tenant.tenantId!, id, body);
  }

  @Delete('tax-reliefs/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  deleteTaxRelief(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.config.deleteTaxRelief(tenant.tenantId!, id);
  }

  @Get('deductions')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listDeductions(@CurrentTenant() tenant: TenantContextData) {
    return this.config.listStatutoryDeductions(tenant.tenantId!);
  }

  @Post('deductions')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  createDeduction(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPayrollStatutoryDeductionSchema))
    body: ReturnType<typeof createPayrollStatutoryDeductionSchema.parse>,
  ) {
    return this.config.createStatutoryDeduction(tenant.tenantId!, body);
  }

  @Patch('deductions/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  updateDeduction(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePayrollStatutoryDeductionSchema))
    body: ReturnType<typeof updatePayrollStatutoryDeductionSchema.parse>,
  ) {
    return this.config.updateStatutoryDeduction(tenant.tenantId!, id, body);
  }

  @Delete('deductions/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  deleteDeduction(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.config.deleteStatutoryDeduction(tenant.tenantId!, id);
  }

  @Get('salary-structures')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listSalaryStructures(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.salaryStructures.list(
      tenant.tenantId!,
      listSalaryStructuresSchema.parse(query),
    );
  }

  @Get('salary-structures/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  getSalaryStructure(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.salaryStructures.get(tenant.tenantId!, id);
  }

  @Post('salary-structures')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  createSalaryStructure(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createSalaryStructureSchema))
    body: ReturnType<typeof createSalaryStructureSchema.parse>,
  ) {
    return this.salaryStructures.create(tenant.tenantId!, body);
  }

  @Patch('salary-structures/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  updateSalaryStructure(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateSalaryStructureSchema))
    body: ReturnType<typeof updateSalaryStructureSchema.parse>,
  ) {
    return this.salaryStructures.update(tenant.tenantId!, id, body);
  }

  @Delete('salary-structures/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  deleteSalaryStructure(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.salaryStructures.delete(tenant.tenantId!, id);
  }

  @Post('simulate')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  simulatePaye(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(simulatePayeSchema))
    body: ReturnType<typeof simulatePayeSchema.parse>,
  ) {
    return this.payroll.simulatePaye(tenant.tenantId!, body);
  }

  @Get('runs')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listRuns(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.payroll.listRuns(
      tenant.tenantId!,
      listPayrollRunsSchema.parse(query),
    );
  }

  @Post('runs')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  createRun(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createPayrollRunSchema))
    body: ReturnType<typeof createPayrollRunSchema.parse>,
  ) {
    return this.payroll.createRun(tenant.tenantId!, body, user.userId);
  }

  @Get('runs/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  getRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payroll.getRun(tenant.tenantId!, id);
  }

  @Post('runs/:id/process')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  processRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payroll.processRun(tenant.tenantId!, id);
  }

  @Post('runs/:id/approve')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  approveRun(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payroll.approveRun(tenant.tenantId!, id, user.userId);
  }

  @Post('runs/:id/pay')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  payRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payroll.payRun(tenant.tenantId!, id);
  }

  @Post('runs/:id/cancel')
  @RequirePermissions(PAYROLL_PERMISSIONS.MANAGE)
  cancelRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payroll.cancelRun(tenant.tenantId!, id);
  }

  @Get('payslips')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listPayslips(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.payroll.listPayslips(
      tenant.tenantId!,
      listPayrollPayslipsSchema.parse(query),
    );
  }

  @Get('payslips/:id')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  getPayslip(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payroll.getPayslip(tenant.tenantId!, id);
  }

  @Get('employees')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  listEmployees(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.payroll.listEmployees(
      tenant.tenantId!,
      listPayrollEmployeesSchema.parse(query),
    );
  }

  @Get('employees/:employeeId/preview')
  @RequirePermissions(PAYROLL_PERMISSIONS.READ)
  previewEmployee(
    @CurrentTenant() tenant: TenantContextData,
    @Param('employeeId', ParseUUIDPipe) employeeId: string,
  ) {
    return this.payroll.previewEmployee(tenant.tenantId!, employeeId);
  }
}
