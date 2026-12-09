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
import { ZodBody } from '@saas/backend-core';
import { ADDON_SLUGS } from '@saas/constants';
import { RequireAddon } from '@saas/marketplace';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import {
  accrueAgentCommissionFromPaymentSchema,
  accrueAgentCommissionFromSaleSchema,
  createManualAgentCommissionSchema,
  createPropertyAgentAssignmentSchema,
  createPropertyAgentPayoutSchema,
  createPropertyAgentSchema,
  createPropertyAgentTerritorySchema,
  createPropertyAgentVisitSchema,
  listPropertyAgentAssignmentsSchema,
  listPropertyAgentCommissionsSchema,
  listPropertyAgentPayoutsSchema,
  listPropertyAgentsSchema,
  listPropertyAgentTerritoriesSchema,
  listPropertyAgentVisitsSchema,
  updatePropertyAgentAssignmentSchema,
  updatePropertyAgentSchema,
  updatePropertyAgentTerritorySchema,
} from '@saas/validation';
import { AGENTS_PERMISSIONS } from '../agents.addon';
import { PropertyAgentAssignmentService } from '../application/property-agent-assignment.service';
import { PropertyAgentCommissionService } from '../application/property-agent-commission.service';
import { PropertyAgentPayoutService } from '../application/property-agent-payout.service';
import { PropertyAgentService } from '../application/property-agent.service';
import {
  PropertyAgentTerritoryService,
  PropertyAgentVisitService,
} from '../application/property-agent-visit.service';

@Controller('agents')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.AGENTS)
export class AgentsController {
  constructor(
    private readonly agents: PropertyAgentService,
    private readonly assignments: PropertyAgentAssignmentService,
    private readonly commissions: PropertyAgentCommissionService,
    private readonly payouts: PropertyAgentPayoutService,
    private readonly visits: PropertyAgentVisitService,
    private readonly territories: PropertyAgentTerritoryService,
  ) {}

  @Get('stats')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  stats(@CurrentTenant() tenant: TenantContextData) {
    return this.agents.getStats(tenant.tenantId!);
  }

  @Get('overview')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  overview(@CurrentTenant() tenant: TenantContextData) {
    return this.agents.getOverview(tenant.tenantId!);
  }

  @Get('overview/commission-analytics')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  commissionAnalytics(@CurrentTenant() tenant: TenantContextData) {
    return this.agents.getCommissionAnalytics(tenant.tenantId!);
  }

  @Get('all')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  listAllAgents(@CurrentTenant() tenant: TenantContextData) {
    return this.agents.listAll(tenant.tenantId!);
  }

  @Get('assignments/list')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  listAssignments(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.assignments.list(
      tenant.tenantId!,
      listPropertyAgentAssignmentsSchema.parse(query),
    );
  }

  @Post('assignments')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  createAssignment(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyAgentAssignmentSchema))
    body: ReturnType<typeof createPropertyAgentAssignmentSchema.parse>,
  ) {
    return this.assignments.create(tenant.tenantId!, body);
  }

  @Patch('assignments/:id')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  updateAssignment(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyAgentAssignmentSchema))
    body: ReturnType<typeof updatePropertyAgentAssignmentSchema.parse>,
  ) {
    return this.assignments.update(tenant.tenantId!, id, body);
  }

  @Get('commissions/list')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  listCommissions(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.commissions.list(
      tenant.tenantId!,
      listPropertyAgentCommissionsSchema.parse(query),
    );
  }

  @Post('commissions/manual')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  createManualCommission(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createManualAgentCommissionSchema))
    body: ReturnType<typeof createManualAgentCommissionSchema.parse>,
  ) {
    return this.commissions.createManual(tenant.tenantId!, body);
  }

  @Post('commissions/accrue-payment')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  accrueFromPayment(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(accrueAgentCommissionFromPaymentSchema))
    body: ReturnType<typeof accrueAgentCommissionFromPaymentSchema.parse>,
  ) {
    return this.commissions.accrueFromPayment(tenant.tenantId!, body.paymentId);
  }

  @Post('commissions/accrue-sale')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  accrueFromSale(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(accrueAgentCommissionFromSaleSchema))
    body: ReturnType<typeof accrueAgentCommissionFromSaleSchema.parse>,
  ) {
    return this.commissions.accrueFromSale(
      tenant.tenantId!,
      body.listingId,
      body.saleAmount,
    );
  }

  @Post('commissions/:id/approve')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  approveCommission(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.commissions.approve(tenant.tenantId!, id);
  }

  @Post('commissions/:id/void')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  voidCommission(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.commissions.voidCommission(tenant.tenantId!, id);
  }

  @Get('payouts/list')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  listPayouts(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.payouts.list(
      tenant.tenantId!,
      listPropertyAgentPayoutsSchema.parse(query),
    );
  }

  @Post('payouts')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  createPayout(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyAgentPayoutSchema))
    body: ReturnType<typeof createPropertyAgentPayoutSchema.parse>,
  ) {
    return this.payouts.create(tenant.tenantId!, body);
  }

  @Post('payouts/:id/mark-paid')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  markPayoutPaid(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.payouts.markPaid(tenant.tenantId!, id);
  }

  @Get('visits/list')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  listVisits(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.visits.list(
      tenant.tenantId!,
      listPropertyAgentVisitsSchema.parse(query),
    );
  }

  @Post('visits')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  createVisit(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyAgentVisitSchema))
    body: ReturnType<typeof createPropertyAgentVisitSchema.parse>,
  ) {
    return this.visits.create(tenant.tenantId!, body);
  }

  @Get('territories/list')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  listTerritories(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.territories.list(
      tenant.tenantId!,
      listPropertyAgentTerritoriesSchema.parse(query),
    );
  }

  @Post('territories')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  createTerritory(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyAgentTerritorySchema))
    body: ReturnType<typeof createPropertyAgentTerritorySchema.parse>,
  ) {
    return this.territories.create(tenant.tenantId!, body);
  }

  @Patch('territories/:id')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  updateTerritory(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyAgentTerritorySchema))
    body: ReturnType<typeof updatePropertyAgentTerritorySchema.parse>,
  ) {
    return this.territories.update(tenant.tenantId!, id, body);
  }

  @Get()
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  listAgents(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.agents.list(
      tenant.tenantId!,
      listPropertyAgentsSchema.parse(query),
    );
  }

  @Post()
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  createAgent(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createPropertyAgentSchema))
    body: ReturnType<typeof createPropertyAgentSchema.parse>,
  ) {
    return this.agents.create(tenant.tenantId!, body);
  }

  @Get(':id/profile')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  getAgentProfile(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.agents.getProfile(tenant.tenantId!, id);
  }

  @Get(':id')
  @RequirePermissions(AGENTS_PERMISSIONS.READ)
  getAgent(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.agents.getById(tenant.tenantId!, id);
  }

  @Patch(':id')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  updateAgent(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePropertyAgentSchema))
    body: ReturnType<typeof updatePropertyAgentSchema.parse>,
  ) {
    return this.agents.update(tenant.tenantId!, id, body);
  }

  @Post(':id/archive')
  @RequirePermissions(AGENTS_PERMISSIONS.MANAGE)
  archiveAgent(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.agents.archive(tenant.tenantId!, id);
  }
}
