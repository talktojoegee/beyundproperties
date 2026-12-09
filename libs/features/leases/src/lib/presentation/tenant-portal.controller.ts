import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import {
  tenantPortalChangePasswordSchema,
  maintenanceMessageSchema,
  tenantPortalInvoicePayConfirmSchema,
  tenantPortalInvoicePaySchema,
  tenantPortalListQuerySchema,
  tenantPortalLoginSchema,
  tenantPortalMaintenanceRequestSchema,
  tenantPortalRenewalRequestSchema,
} from '@saas/validation';
import { TenantPortalService } from '../application/tenant-portal.service';
import {
  CurrentPortalResident,
  PortalResidentContext,
  ResidentPortalGuard,
} from './resident-portal.guard';

@Controller('tenant-portal')
@Public()
@SkipTenant()
export class TenantPortalController {
  constructor(private readonly portal: TenantPortalService) {}

  @Post('auth/logout')
  @UseGuards(ResidentPortalGuard)
  logout(@CurrentPortalResident() actor: PortalResidentContext) {
    return this.portal.logout(actor.tenantId, actor.residentId);
  }

  @Post('auth/login')
  login(
    @Body(ZodBody(tenantPortalLoginSchema))
    body: ReturnType<typeof tenantPortalLoginSchema.parse>,
  ) {
    return this.portal.login(body);
  }

  @Get('calendar')
  @UseGuards(ResidentPortalGuard)
  calendar(@CurrentPortalResident() actor: PortalResidentContext) {
    return this.portal.listCalendar(actor.tenantId, actor.residentId);
  }

  @Get('home')
  @UseGuards(ResidentPortalGuard)
  home(@CurrentPortalResident() actor: PortalResidentContext) {
    return this.portal.getHome(actor.tenantId, actor.residentId);
  }

  @Get('leases')
  @UseGuards(ResidentPortalGuard)
  leases(@CurrentPortalResident() actor: PortalResidentContext) {
    return this.portal.listLeases(actor.tenantId, actor.residentId);
  }

  @Get('leases/:leaseId/payments')
  @UseGuards(ResidentPortalGuard)
  payments(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('leaseId') leaseId: string,
  ) {
    return this.portal.listPayments(actor.tenantId, actor.residentId, leaseId);
  }

  @Get('payments')
  @UseGuards(ResidentPortalGuard)
  paymentPage(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Query() query: Record<string, unknown>,
  ) {
    return this.portal.pagePayments(
      actor.tenantId,
      actor.residentId,
      tenantPortalListQuerySchema.parse(query),
    );
  }

  @Get('payments/:paymentId/receipt')
  @UseGuards(ResidentPortalGuard)
  paymentReceipt(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('paymentId') paymentId: string,
  ) {
    return this.portal.readPaymentReceipt(
      actor.tenantId,
      actor.residentId,
      paymentId,
    );
  }

  @Get('invoices')
  @UseGuards(ResidentPortalGuard)
  invoices(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Query() query: Record<string, unknown>,
  ) {
    return this.portal.pageInvoices(
      actor.tenantId,
      actor.residentId,
      tenantPortalListQuerySchema.parse(query),
    );
  }

  @Get('invoices/:invoiceId')
  @UseGuards(ResidentPortalGuard)
  invoice(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.portal.invoiceDetail(
      actor.tenantId,
      actor.residentId,
      invoiceId,
    );
  }

  @Post('invoices/:invoiceId/pay')
  @UseGuards(ResidentPortalGuard)
  startInvoicePayment(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('invoiceId') invoiceId: string,
    @Body(ZodBody(tenantPortalInvoicePaySchema))
    body: ReturnType<typeof tenantPortalInvoicePaySchema.parse>,
  ) {
    return this.portal.startInvoicePayment(
      actor.tenantId,
      actor.residentId,
      invoiceId,
      body,
    );
  }

  @Post('invoices/:invoiceId/pay/confirm')
  @UseGuards(ResidentPortalGuard)
  confirmInvoicePayment(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('invoiceId') invoiceId: string,
    @Body(ZodBody(tenantPortalInvoicePayConfirmSchema))
    body: ReturnType<typeof tenantPortalInvoicePayConfirmSchema.parse>,
  ) {
    return this.portal.confirmInvoicePayment(
      actor.tenantId,
      actor.residentId,
      invoiceId,
      body,
    );
  }

  @Get('invoices/:invoiceId/file')
  @UseGuards(ResidentPortalGuard)
  invoiceFile(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('invoiceId') invoiceId: string,
  ) {
    return this.portal.readInvoiceFile(
      actor.tenantId,
      actor.residentId,
      invoiceId,
    );
  }

  @Get('maintenance')
  @UseGuards(ResidentPortalGuard)
  maintenance(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Query() query: Record<string, unknown>,
  ) {
    return this.portal.pageMaintenance(
      actor.tenantId,
      actor.residentId,
      tenantPortalListQuerySchema.parse(query),
    );
  }

  @Post('maintenance')
  @UseGuards(ResidentPortalGuard)
  createMaintenance(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Body(ZodBody(tenantPortalMaintenanceRequestSchema))
    body: ReturnType<typeof tenantPortalMaintenanceRequestSchema.parse>,
  ) {
    return this.portal.createMaintenance(
      actor.tenantId,
      actor.residentId,
      body,
    );
  }

  @Get('maintenance/schedules')
  @UseGuards(ResidentPortalGuard)
  maintenanceSchedules(@CurrentPortalResident() actor: PortalResidentContext) {
    return this.portal.listSchedules(actor.tenantId, actor.residentId);
  }

  @Get('maintenance/:requestId')
  @UseGuards(ResidentPortalGuard)
  maintenanceThread(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('requestId') requestId: string,
  ) {
    return this.portal.maintenanceThread(
      actor.tenantId,
      actor.residentId,
      requestId,
    );
  }

  @Post('maintenance/:requestId/messages')
  @UseGuards(ResidentPortalGuard)
  addMaintenanceMessage(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('requestId') requestId: string,
    @Body(ZodBody(maintenanceMessageSchema))
    body: ReturnType<typeof maintenanceMessageSchema.parse>,
  ) {
    return this.portal.addMaintenanceMessage(
      actor.tenantId,
      actor.residentId,
      requestId,
      'resident',
      body,
    );
  }

  @Get('renewals')
  @UseGuards(ResidentPortalGuard)
  renewals(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Query() query: Record<string, unknown>,
  ) {
    return this.portal.pageRenewals(
      actor.tenantId,
      actor.residentId,
      tenantPortalListQuerySchema.parse(query),
    );
  }

  @Post('renewals')
  @UseGuards(ResidentPortalGuard)
  requestRenewal(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Body(ZodBody(tenantPortalRenewalRequestSchema))
    body: ReturnType<typeof tenantPortalRenewalRequestSchema.parse>,
  ) {
    return this.portal.requestRenewal(actor.tenantId, actor.residentId, body);
  }

  @Get('documents')
  @UseGuards(ResidentPortalGuard)
  pageDocuments(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Query() query: Record<string, unknown>,
  ) {
    return this.portal.pageDocuments(
      actor.tenantId,
      actor.residentId,
      tenantPortalListQuerySchema.parse(query),
    );
  }

  @Get('documents/:documentId')
  @UseGuards(ResidentPortalGuard)
  readDocument(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Param('documentId') documentId: string,
  ) {
    return this.portal.readDocument(
      actor.tenantId,
      actor.residentId,
      documentId,
    );
  }

  @Post('password')
  @UseGuards(ResidentPortalGuard)
  changePassword(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Body(ZodBody(tenantPortalChangePasswordSchema))
    body: ReturnType<typeof tenantPortalChangePasswordSchema.parse>,
  ) {
    return this.portal.changePassword(actor.tenantId, actor.residentId, body);
  }
}
