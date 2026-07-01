import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ZodBody } from '@saas/backend-core';
import { PERMISSIONS } from '@saas/constants';
import { CurrentUser } from '@saas/auth';
import { AuthenticatedUser } from '@saas/domain-identity';
import { RequirePermissions } from '@saas/permissions';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import { TenantContextData } from '@saas/utils';
import { checkoutSchema } from '@saas/validation';
import { SubscriptionService } from '../application/subscription.service';

@Controller('billing')
@RequireTenant()
export class BillingController {
  constructor(private readonly subscriptions: SubscriptionService) {}

  @Get('providers')
  @RequirePermissions(PERMISSIONS.BILLING_READ)
  listProviders() {
    return this.subscriptions.listProviders();
  }

  @Get('subscriptions')
  @RequirePermissions(PERMISSIONS.BILLING_READ)
  listSubscriptions(@CurrentTenant() tenant: TenantContextData) {
    return this.subscriptions.listSubscriptions(tenant.tenantId!);
  }

  @Post('checkout')
  @RequirePermissions(PERMISSIONS.BILLING_CHECKOUT)
  checkout(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(checkoutSchema))
    body: ReturnType<typeof checkoutSchema.parse>,
  ) {
    return this.subscriptions.createCheckout(
      tenant.tenantId!,
      user.email,
      body,
    );
  }

  @Post('subscriptions/:addonSlug/cancel')
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  cancel(
    @CurrentTenant() tenant: TenantContextData,
    @Param('addonSlug') addonSlug: string,
  ) {
    return this.subscriptions.cancelSubscription(tenant.tenantId!, addonSlug);
  }

  @Post('subscriptions/:addonSlug/sync')
  @RequirePermissions(PERMISSIONS.BILLING_CHECKOUT)
  syncCheckout(
    @CurrentTenant() tenant: TenantContextData,
    @Param('addonSlug') addonSlug: string,
  ) {
    return this.subscriptions.syncCheckoutCompletion(
      tenant.tenantId!,
      addonSlug,
    );
  }
}
