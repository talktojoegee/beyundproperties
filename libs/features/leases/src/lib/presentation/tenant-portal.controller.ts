import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Public, ZodBody } from '@saas/backend-core';
import { SkipTenant } from '@saas/tenancy';
import {
  tenantPortalChangePasswordSchema,
  tenantPortalLoginSchema,
  tenantPortalRenewalRequestSchema,
  tenantPortalUpdateProfileSchema,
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

  @Post('auth/login')
  login(
    @Body(ZodBody(tenantPortalLoginSchema))
    body: ReturnType<typeof tenantPortalLoginSchema.parse>,
  ) {
    return this.portal.login(body);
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

  @Get('renewals')
  @UseGuards(ResidentPortalGuard)
  renewals(@CurrentPortalResident() actor: PortalResidentContext) {
    return this.portal.listMyRenewals(actor.tenantId, actor.residentId);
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

  @Patch('profile')
  @UseGuards(ResidentPortalGuard)
  updateProfile(
    @CurrentPortalResident() actor: PortalResidentContext,
    @Body(ZodBody(tenantPortalUpdateProfileSchema))
    body: ReturnType<typeof tenantPortalUpdateProfileSchema.parse>,
  ) {
    return this.portal.updateProfile(actor.tenantId, actor.residentId, body);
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
