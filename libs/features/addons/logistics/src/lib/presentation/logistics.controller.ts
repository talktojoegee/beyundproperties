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
  assignLogisticsRiderSchema,
  collectLogisticsCodSchema,
  createLogisticsDeliveryRunSchema,
  createLogisticsHubSchema,
  createLogisticsPricingRuleSchema,
  createLogisticsRiderSchema,
  createLogisticsShipmentSchema,
  createLogisticsZoneSchema,
  failLogisticsDeliverySchema,
  geocodeLogisticsSchema,
  listLogisticsCodSchema,
  listLogisticsCommissionsSchema,
  listLogisticsDeliveryRunsSchema,
  listLogisticsDispatchSchema,
  listLogisticsHubsSchema,
  listLogisticsMapMarkersSchema,
  listLogisticsPricingRulesSchema,
  listLogisticsRidersSchema,
  listLogisticsShipmentsSchema,
  listLogisticsZonesSchema,
  logisticsDistanceSchema,
  logisticsOverviewQuerySchema,
  logisticsShipmentActionSchema,
  moveShipmentToHubSchema,
  quoteLogisticsPricingSchema,
  remitLogisticsCodSchema,
  returnLogisticsShipmentSchema,
  setShipmentZoneSchema,
  settleLogisticsCodSchema,
  transitionLogisticsShipmentSchema,
  updateLogisticsCommissionSchema,
  updateLogisticsDeliveryRunSchema,
  updateLogisticsHubSchema,
  updateLogisticsPricingRuleSchema,
  updateLogisticsRiderSchema,
  updateLogisticsSettingsSchema,
  updateLogisticsShipmentSchema,
  updateLogisticsZoneSchema,
  createLogisticsContactSchema,
  listLogisticsContactsSchema,
  notifyLogisticsShipmentSchema,
  notifyLogisticsContactSchema,
  updateLogisticsContactSchema,
} from '@saas/validation';
import { LogisticsContactService } from '../application/logistics-contact.service';
import { LogisticsFinanceService } from '../application/logistics-finance.service';
import { LogisticsMapService } from '../application/logistics-map.service';
import { LogisticsNotifyService } from '../application/logistics-notify.service';
import { LogisticsOpsService } from '../application/logistics-ops.service';
import { LogisticsRiderService } from '../application/logistics-rider.service';
import { LogisticsService } from '../application/logistics.service';
import { LOGISTICS_PERMISSIONS } from '../logistics.addon';

@Controller('logistics')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.LOGISTICS)
export class LogisticsController {
  constructor(
    private readonly logistics: LogisticsService,
    private readonly riders: LogisticsRiderService,
    private readonly ops: LogisticsOpsService,
    private readonly finance: LogisticsFinanceService,
    private readonly maps: LogisticsMapService,
    private readonly contacts: LogisticsContactService,
    private readonly notify: LogisticsNotifyService,
  ) {}

  @Get('overview')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  overview(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.logistics.getOverview(
      tenant.tenantId!,
      logisticsOverviewQuerySchema.parse(query),
    );
  }

  // ── Contacts (address book) ───────────────────────────────────────────────

  @Get('contacts')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listContacts(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.contacts.list(
      tenant.tenantId!,
      listLogisticsContactsSchema.parse(query),
    );
  }

  @Get('contacts/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  getContactProfile(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: Record<string, string>,
  ) {
    const page = query.page ? Number(query.page) : 1;
    const limit = query.limit ? Number(query.limit) : 25;
    const partyRole =
      query.partyRole === 'sender' || query.partyRole === 'recipient'
        ? query.partyRole
        : 'all';
    return this.contacts.getProfile(tenant.tenantId!, id, {
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 25,
      partyRole,
    });
  }

  @Post('contacts/:id/notify')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  notifyContact(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(notifyLogisticsContactSchema))
    body: ReturnType<typeof notifyLogisticsContactSchema.parse>,
  ) {
    return this.notify.notifyContact(tenant.tenantId!, id, body);
  }

  @Post('contacts')
  @RequirePermissions(LOGISTICS_PERMISSIONS.CREATE)
  createContact(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLogisticsContactSchema))
    body: ReturnType<typeof createLogisticsContactSchema.parse>,
  ) {
    return this.contacts.create(tenant.tenantId!, body);
  }

  @Patch('contacts/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  updateContact(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsContactSchema))
    body: ReturnType<typeof updateLogisticsContactSchema.parse>,
  ) {
    return this.contacts.update(tenant.tenantId!, id, body);
  }

  @Delete('contacts/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  deleteContact(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contacts.softDelete(tenant.tenantId!, id);
  }

  @Get('settings')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  getSettings(@CurrentTenant() tenant: TenantContextData) {
    return this.logistics.getSettings(tenant.tenantId!);
  }

  @Patch('settings')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_SETTINGS)
  updateSettings(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(updateLogisticsSettingsSchema))
    body: ReturnType<typeof updateLogisticsSettingsSchema.parse>,
  ) {
    return this.logistics.updateSettings(tenant.tenantId!, body);
  }

  // ── Pricing ───────────────────────────────────────────────────────────────

  @Get('pricing/rules')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listPricingRules(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.finance.listPricingRules(
      tenant.tenantId!,
      listLogisticsPricingRulesSchema.parse(query),
    );
  }

  @Post('pricing/rules')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_PRICING)
  createPricingRule(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLogisticsPricingRuleSchema))
    body: ReturnType<typeof createLogisticsPricingRuleSchema.parse>,
  ) {
    return this.finance.createPricingRule(tenant.tenantId!, body);
  }

  @Patch('pricing/rules/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_PRICING)
  updatePricingRule(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsPricingRuleSchema))
    body: ReturnType<typeof updateLogisticsPricingRuleSchema.parse>,
  ) {
    return this.finance.updatePricingRule(tenant.tenantId!, id, body);
  }

  @Post('pricing/quote')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  quotePricing(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(quoteLogisticsPricingSchema))
    body: ReturnType<typeof quoteLogisticsPricingSchema.parse>,
  ) {
    return this.finance.quote(tenant.tenantId!, body);
  }

  // ── Maps ──────────────────────────────────────────────────────────────────

  @Get('map/config')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  mapConfig(@CurrentTenant() tenant: TenantContextData) {
    return this.maps.getMapConfig(tenant.tenantId!);
  }

  @Get('map/markers')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  mapMarkers(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.maps.listMarkers(
      tenant.tenantId!,
      listLogisticsMapMarkersSchema.parse(query),
    );
  }

  @Post('map/geocode')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  geocode(
    @Body(ZodBody(geocodeLogisticsSchema))
    body: ReturnType<typeof geocodeLogisticsSchema.parse>,
  ) {
    return this.maps.geocode(body);
  }

  @Post('map/distance')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  distance(
    @Body(ZodBody(logisticsDistanceSchema))
    body: ReturnType<typeof logisticsDistanceSchema.parse>,
  ) {
    return this.maps.distanceKm(body.from, body.to);
  }

  // ── COD ───────────────────────────────────────────────────────────────────

  @Get('cod/overview')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  codOverview(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.finance.getCodOverview(
      tenant.tenantId!,
      logisticsOverviewQuerySchema.parse(query),
    );
  }

  @Get('cod/shipments')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listCodShipments(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.finance.listCodShipments(
      tenant.tenantId!,
      listLogisticsCodSchema.parse(query),
    );
  }

  @Post('shipments/:id/cod/collect')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_COD)
  collectCod(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(collectLogisticsCodSchema))
    body: ReturnType<typeof collectLogisticsCodSchema.parse>,
  ) {
    return this.finance.collectCod(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/cod/remit')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_COD)
  remitCod(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(remitLogisticsCodSchema))
    body: ReturnType<typeof remitLogisticsCodSchema.parse>,
  ) {
    return this.finance.remitCod(tenant.tenantId!, id, user.membershipId, body);
  }

  @Post('shipments/:id/cod/settle')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_COD)
  settleCod(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(settleLogisticsCodSchema))
    body: ReturnType<typeof settleLogisticsCodSchema.parse>,
  ) {
    return this.finance.settleCod(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  // ── Commissions ───────────────────────────────────────────────────────────

  @Get('commissions')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listCommissions(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.finance.listCommissions(
      tenant.tenantId!,
      listLogisticsCommissionsSchema.parse(query),
    );
  }

  @Patch('commissions/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_RIDERS)
  updateCommission(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsCommissionSchema))
    body: ReturnType<typeof updateLogisticsCommissionSchema.parse>,
  ) {
    return this.finance.updateCommission(tenant.tenantId!, id, body);
  }

  // ── Hubs ──────────────────────────────────────────────────────────────────

  @Get('hubs')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listHubs(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ops.listHubs(
      tenant.tenantId!,
      listLogisticsHubsSchema.parse(query),
    );
  }

  @Get('hubs/options')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  hubOptions(@CurrentTenant() tenant: TenantContextData) {
    return this.ops.listHubOptions(tenant.tenantId!);
  }

  @Post('hubs')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_HUBS)
  createHub(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLogisticsHubSchema))
    body: ReturnType<typeof createLogisticsHubSchema.parse>,
  ) {
    return this.ops.createHub(tenant.tenantId!, body);
  }

  @Patch('hubs/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_HUBS)
  updateHub(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsHubSchema))
    body: ReturnType<typeof updateLogisticsHubSchema.parse>,
  ) {
    return this.ops.updateHub(tenant.tenantId!, id, body);
  }

  // ── Zones ─────────────────────────────────────────────────────────────────

  @Get('zones')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listZones(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ops.listZones(
      tenant.tenantId!,
      listLogisticsZonesSchema.parse(query),
    );
  }

  @Get('zones/options')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  zoneOptions(@CurrentTenant() tenant: TenantContextData) {
    return this.ops.listZoneOptions(tenant.tenantId!);
  }

  @Post('zones')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_ZONES)
  createZone(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLogisticsZoneSchema))
    body: ReturnType<typeof createLogisticsZoneSchema.parse>,
  ) {
    return this.ops.createZone(tenant.tenantId!, body);
  }

  @Patch('zones/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_ZONES)
  updateZone(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsZoneSchema))
    body: ReturnType<typeof updateLogisticsZoneSchema.parse>,
  ) {
    return this.ops.updateZone(tenant.tenantId!, id, body);
  }

  // ── Dispatch ──────────────────────────────────────────────────────────────

  @Get('dispatch/board')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  dispatchBoard(@CurrentTenant() tenant: TenantContextData) {
    return this.ops.getDispatchBoard(tenant.tenantId!);
  }

  @Get('dispatch/queue')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  dispatchQueue(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ops.listDispatchQueue(
      tenant.tenantId!,
      listLogisticsDispatchSchema.parse(query),
    );
  }

  // ── Delivery runs ─────────────────────────────────────────────────────────

  @Get('runs')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listRuns(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    return this.ops.listRuns(
      tenant.tenantId!,
      listLogisticsDeliveryRunsSchema.parse(query),
    );
  }

  @Post('runs')
  @RequirePermissions(LOGISTICS_PERMISSIONS.DISPATCH)
  createRun(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLogisticsDeliveryRunSchema))
    body: ReturnType<typeof createLogisticsDeliveryRunSchema.parse>,
  ) {
    return this.ops.createRun(tenant.tenantId!, body);
  }

  @Get('runs/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  getRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ops.getRun(tenant.tenantId!, id);
  }

  @Patch('runs/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.DISPATCH)
  updateRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsDeliveryRunSchema))
    body: ReturnType<typeof updateLogisticsDeliveryRunSchema.parse>,
  ) {
    return this.ops.updateRun(tenant.tenantId!, id, body);
  }

  @Post('runs/:id/start')
  @RequirePermissions(LOGISTICS_PERMISSIONS.DISPATCH)
  startRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ops.startRun(tenant.tenantId!, id);
  }

  @Post('runs/:id/complete')
  @RequirePermissions(LOGISTICS_PERMISSIONS.DISPATCH)
  completeRun(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ops.completeRun(tenant.tenantId!, id);
  }

  // ── Riders ────────────────────────────────────────────────────────────────

  @Get('riders')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listRiders(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listLogisticsRidersSchema.parse(query);
    return this.riders.list(tenant.tenantId!, parsed);
  }

  @Get('riders/options')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  riderOptions(@CurrentTenant() tenant: TenantContextData) {
    return this.riders.listActive(tenant.tenantId!);
  }

  @Post('riders')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_RIDERS)
  createRider(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(createLogisticsRiderSchema))
    body: ReturnType<typeof createLogisticsRiderSchema.parse>,
  ) {
    return this.riders.create(tenant.tenantId!, body);
  }

  @Get('riders/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  getRider(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.riders.get(tenant.tenantId!, id);
  }

  @Patch('riders/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_RIDERS)
  updateRider(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsRiderSchema))
    body: ReturnType<typeof updateLogisticsRiderSchema.parse>,
  ) {
    return this.riders.update(tenant.tenantId!, id, body);
  }

  @Delete('riders/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_RIDERS)
  deleteRider(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.riders.softDelete(tenant.tenantId!, id);
  }

  // ── Shipments ─────────────────────────────────────────────────────────────

  @Get('shipments')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  listShipments(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listLogisticsShipmentsSchema.parse(query);
    return this.logistics.listShipments(tenant.tenantId!, parsed);
  }

  @Post('shipments')
  @RequirePermissions(LOGISTICS_PERMISSIONS.CREATE)
  createShipment(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createLogisticsShipmentSchema))
    body: ReturnType<typeof createLogisticsShipmentSchema.parse>,
  ) {
    return this.logistics.createShipment(
      tenant.tenantId!,
      user.membershipId,
      body,
    );
  }

  @Get('shipments/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.VIEW)
  getShipment(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.logistics.getShipment(tenant.tenantId!, id);
  }

  @Patch('shipments/:id')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  updateShipment(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateLogisticsShipmentSchema))
    body: ReturnType<typeof updateLogisticsShipmentSchema.parse>,
  ) {
    return this.logistics.updateShipment(tenant.tenantId!, id, body);
  }

  @Post('shipments/:id/transitions')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  transitionShipment(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(transitionLogisticsShipmentSchema))
    body: ReturnType<typeof transitionLogisticsShipmentSchema.parse>,
  ) {
    return this.logistics.transitionShipment(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/assign-rider')
  @RequirePermissions(LOGISTICS_PERMISSIONS.ASSIGN_RIDER)
  assignRider(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(assignLogisticsRiderSchema))
    body: ReturnType<typeof assignLogisticsRiderSchema.parse>,
  ) {
    return this.logistics.assignRider(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/pickup')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  confirmPickup(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(logisticsShipmentActionSchema))
    body: ReturnType<typeof logisticsShipmentActionSchema.parse>,
  ) {
    return this.logistics.confirmPickup(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/out-for-delivery')
  @RequirePermissions(LOGISTICS_PERMISSIONS.DISPATCH)
  markOutForDelivery(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(logisticsShipmentActionSchema))
    body: ReturnType<typeof logisticsShipmentActionSchema.parse>,
  ) {
    return this.logistics.markOutForDelivery(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/deliver')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  confirmDelivery(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(logisticsShipmentActionSchema))
    body: ReturnType<typeof logisticsShipmentActionSchema.parse>,
  ) {
    return this.logistics.confirmDelivery(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/fail-delivery')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  failDelivery(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(failLogisticsDeliverySchema))
    body: ReturnType<typeof failLogisticsDeliverySchema.parse>,
  ) {
    return this.logistics.failDelivery(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/return')
  @RequirePermissions(LOGISTICS_PERMISSIONS.MANAGE_RETURNS)
  initiateReturn(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(returnLogisticsShipmentSchema))
    body: ReturnType<typeof returnLogisticsShipmentSchema.parse>,
  ) {
    return this.logistics.initiateReturn(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/move-to-hub')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  moveToHub(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(moveShipmentToHubSchema))
    body: ReturnType<typeof moveShipmentToHubSchema.parse>,
  ) {
    return this.ops.moveShipmentToHub(
      tenant.tenantId!,
      id,
      user.membershipId,
      body,
    );
  }

  @Post('shipments/:id/set-zone')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  setZone(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(setShipmentZoneSchema))
    body: ReturnType<typeof setShipmentZoneSchema.parse>,
  ) {
    return this.ops.setShipmentZone(tenant.tenantId!, id, body);
  }

  @Post('shipments/:id/notify')
  @RequirePermissions(LOGISTICS_PERMISSIONS.UPDATE)
  notifyShipment(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(notifyLogisticsShipmentSchema))
    body: ReturnType<typeof notifyLogisticsShipmentSchema.parse>,
  ) {
    return this.notify.notifyShipment(tenant.tenantId!, id, body);
  }
}
