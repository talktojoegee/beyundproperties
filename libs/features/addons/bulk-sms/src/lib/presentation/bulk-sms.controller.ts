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
  bulkSmsPaginationSchema,
  createPhoneGroupSchema,
  createSenderIdSchema,
  previewBulkSmsSchema,
  scheduleBulkSmsSchema,
  sendBulkSmsSchema,
  updatePhoneGroupSchema,
  verifyWalletTopUpSchema,
} from '@saas/validation';
import { BulkSmsService } from '../application/bulk-sms.service';
import { BULK_SMS_PERMISSIONS } from '../bulk-sms.addon';

@Controller('bulksms')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.BULK_SMS)
export class BulkSmsController {
  constructor(private readonly bulkSms: BulkSmsService) {}

  // Wallet
  @Get('wallet')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  wallet(@CurrentTenant() tenant: TenantContextData) {
    return this.bulkSms.walletSummary(tenant.tenantId!);
  }

  @Get('wallet/transactions')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  transactions(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const { page, pageSize } = bulkSmsPaginationSchema.parse(query);
    return this.bulkSms.listTransactions(tenant.tenantId!, page, pageSize);
  }

  @Post('wallet/verify')
  @RequirePermissions(BULK_SMS_PERMISSIONS.WALLET)
  verifyTopUp(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(verifyWalletTopUpSchema))
    body: ReturnType<typeof verifyWalletTopUpSchema.parse>,
  ) {
    return this.bulkSms.verifyTopUp(tenant.tenantId!, body);
  }

  @Get('wallet/paystack-charge')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  paystackCharge(@Query('amount') amount: string) {
    return this.bulkSms.getPaystackCharge(Number(amount));
  }

  // Phone groups
  @Get('phone-groups')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  listGroups(@CurrentTenant() tenant: TenantContextData) {
    return this.bulkSms.listPhoneGroups(tenant.tenantId!);
  }

  @Post('phone-groups')
  @RequirePermissions(BULK_SMS_PERMISSIONS.MANAGE)
  createGroup(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createPhoneGroupSchema))
    body: ReturnType<typeof createPhoneGroupSchema.parse>,
  ) {
    return this.bulkSms.createPhoneGroup(tenant.tenantId!, body, user.userId);
  }

  @Patch('phone-groups/:id')
  @RequirePermissions(BULK_SMS_PERMISSIONS.MANAGE)
  updateGroup(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updatePhoneGroupSchema))
    body: ReturnType<typeof updatePhoneGroupSchema.parse>,
  ) {
    return this.bulkSms.updatePhoneGroup(tenant.tenantId!, id, body);
  }

  @Delete('phone-groups/:id')
  @RequirePermissions(BULK_SMS_PERMISSIONS.MANAGE)
  removeGroup(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bulkSms.removePhoneGroup(tenant.tenantId!, id);
  }

  // Sender IDs
  @Get('sender-ids')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  listSenderIds(@CurrentTenant() tenant: TenantContextData) {
    return this.bulkSms.listSenderIds(tenant.tenantId!);
  }

  @Post('sender-ids')
  @RequirePermissions(BULK_SMS_PERMISSIONS.MANAGE)
  createSenderId(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createSenderIdSchema))
    body: ReturnType<typeof createSenderIdSchema.parse>,
  ) {
    return this.bulkSms.createSenderId(tenant.tenantId!, body, user.userId);
  }

  @Post('sender-ids/:id/refresh')
  @RequirePermissions(BULK_SMS_PERMISSIONS.MANAGE)
  refreshSenderId(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bulkSms.refreshSenderId(tenant.tenantId!, id);
  }

  // Compose / send / history
  @Post('preview')
  @RequirePermissions(BULK_SMS_PERMISSIONS.SEND)
  preview(
    @CurrentTenant() tenant: TenantContextData,
    @Body(ZodBody(previewBulkSmsSchema))
    body: ReturnType<typeof previewBulkSmsSchema.parse>,
  ) {
    return this.bulkSms.preview(tenant.tenantId!, body);
  }

  @Post('send')
  @RequirePermissions(BULK_SMS_PERMISSIONS.SEND)
  send(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(sendBulkSmsSchema))
    body: ReturnType<typeof sendBulkSmsSchema.parse>,
  ) {
    return this.bulkSms.send(tenant.tenantId!, body, user.userId);
  }

  @Post('schedule')
  @RequirePermissions(BULK_SMS_PERMISSIONS.SEND)
  schedule(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(scheduleBulkSmsSchema))
    body: ReturnType<typeof scheduleBulkSmsSchema.parse>,
  ) {
    return this.bulkSms.createSchedule(tenant.tenantId!, body, user.userId);
  }

  @Get('schedules')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  schedules(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const { page, pageSize } = bulkSmsPaginationSchema.parse(query);
    return this.bulkSms.listSchedules(tenant.tenantId!, page, pageSize);
  }

  @Get('schedules/:id')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  getSchedule(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bulkSms.getSchedule(tenant.tenantId!, id);
  }

  @Post('schedules/:id/cancel')
  @RequirePermissions(BULK_SMS_PERMISSIONS.SEND)
  cancelSchedule(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bulkSms.cancelSchedule(tenant.tenantId!, id);
  }

  @Get('history')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  history(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const { page, pageSize } = bulkSmsPaginationSchema.parse(query);
    return this.bulkSms.listHistory(tenant.tenantId!, page, pageSize);
  }

  @Get('history/:id')
  @RequirePermissions(BULK_SMS_PERMISSIONS.READ)
  getMessage(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.bulkSms.getMessage(tenant.tenantId!, id);
  }
}
