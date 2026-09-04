import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { PERMISSIONS } from '@saas/constants';
import { RequireAdminPermissions } from '@saas/permissions';
import { SkipTenant } from '@saas/tenancy';
import { AiCreditService } from '../application/ai-credit.service';

@Controller('platform/ai-credits')
@SkipTenant()
export class PlatformAiCreditsController {
  constructor(private readonly credits: AiCreditService) {}

  @Get('settings')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  getSettings() {
    return this.credits.getSettings();
  }

  @Patch('settings')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  updateSettings(
    @Body()
    body: {
      creditsPerPrompt?: number;
      creditsPerToolCall?: number;
      freeMonthlyCredits?: number;
      lowBalanceThreshold?: number;
    },
  ) {
    return this.credits.updateSettings(body);
  }

  @Get('packs')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  listPacks() {
    return this.credits.listAllPacks();
  }

  @Post('packs')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  createPack(
    @Body()
    body: {
      name: string;
      description?: string;
      credits: number;
      price: number;
      currency?: string;
      bonusCredits?: number;
      badge?: string;
      sortOrder?: number;
    },
  ) {
    return this.credits.createPack(body);
  }

  @Patch('packs/:id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  updatePack(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      name?: string;
      description?: string;
      credits?: number;
      price?: number;
      currency?: string;
      bonusCredits?: number;
      badge?: string;
      sortOrder?: number;
      isActive?: boolean;
    },
  ) {
    return this.credits.updatePack(id, body);
  }

  @Delete('packs/:id')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  deletePack(@Param('id', ParseUUIDPipe) id: string) {
    return this.credits.deletePack(id);
  }

  @Get('revenue')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  getRevenue() {
    return this.credits.getRevenueOverview();
  }

  @Post('members/:membershipId/top-up')
  @RequireAdminPermissions(PERMISSIONS.PLATFORM_ADDON_CATALOG_WRITE)
  topUpMember(
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @Body() body: { tenantId: string; amount: number; description: string },
  ) {
    return this.credits.adminTopUp(
      body.tenantId,
      membershipId,
      body.amount,
      body.description,
    );
  }
}
