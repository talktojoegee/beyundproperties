import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '@saas/auth';
import type { AuthenticatedUser } from '@saas/domain-identity';
import { CurrentTenant, RequireTenant } from '@saas/tenancy';
import type { TenantContextData } from '@saas/utils';
import { AiCreditService } from '../application/ai-credit.service';

/**
 * Shared AI credits wallet for any tenant member.
 * Not gated by AI Assistant or Content Creator addons — the wallet is platform-wide.
 */
@Controller('workspace/ai-credits')
@RequireTenant()
export class WorkspaceAiCreditsController {
  constructor(private readonly credits: AiCreditService) {}

  @Get('balance')
  async getBalance(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
  ) {
    const [balance, settings] = await Promise.all([
      this.credits.getBalance(tenant.tenantId!, user.membershipId!),
      this.credits.getSettings(),
    ]);
    return { ...balance, ...settings };
  }

  @Get('packs')
  getPacks() {
    return this.credits.listPacks();
  }

  @Post('purchase/initiate')
  initiatePurchase(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Body() body: { packId: string },
  ) {
    return this.credits.initiatePackPurchase(
      tenant.tenantId!,
      user.membershipId!,
      user.email,
      body.packId,
    );
  }

  @Post('purchase/verify')
  verifyPurchase(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
    @Body() body: { reference: string },
  ) {
    return this.credits.verifyAndCreditPurchase(
      tenant.tenantId!,
      user.membershipId!,
      body.reference,
    );
  }

  @Get('transactions')
  getTransactions(
    @CurrentUser() user: AuthenticatedUser,
    @CurrentTenant() tenant: TenantContextData,
  ) {
    return this.credits.getTransactions(tenant.tenantId!, user.membershipId!, {
      page: 1,
      limit: 50,
    });
  }
}
