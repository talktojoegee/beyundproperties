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
  createCalendarEntrySchema,
  listCalendarEntriesSchema,
  listCalendarPublicHolidaysSchema,
  updateCalendarEntrySchema,
} from '@saas/validation';
import { CalendarService } from '../application/calendar.service';
import { CALENDAR_PERMISSIONS } from '../calendar.addon';

@Controller('calendar')
@RequireTenant()
@RequireAddon(ADDON_SLUGS.CALENDAR)
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  @Get('public-holidays')
  @RequirePermissions(CALENDAR_PERMISSIONS.READ)
  listPublicHolidays(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCalendarPublicHolidaysSchema.parse(query);
    return this.calendar.listPublicHolidays(tenant.tenantId!, parsed);
  }

  @Get('entries')
  @RequirePermissions(CALENDAR_PERMISSIONS.READ)
  listEntries(
    @CurrentTenant() tenant: TenantContextData,
    @Query() query: Record<string, string>,
  ) {
    const parsed = listCalendarEntriesSchema.parse(query);
    return this.calendar.listEntries(tenant.tenantId!, parsed.from, parsed.to);
  }

  @Get('entries/:id')
  @RequirePermissions(CALENDAR_PERMISSIONS.READ)
  getEntry(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.calendar.getEntry(tenant.tenantId!, id);
  }

  @Post('entries')
  @RequirePermissions(CALENDAR_PERMISSIONS.MANAGE)
  createEntry(
    @CurrentTenant() tenant: TenantContextData,
    @CurrentUser() user: AuthenticatedUser,
    @Body(ZodBody(createCalendarEntrySchema))
    body: ReturnType<typeof createCalendarEntrySchema.parse>,
  ) {
    return this.calendar.createEntry(tenant.tenantId!, user.membershipId, body);
  }

  @Patch('entries/:id')
  @RequirePermissions(CALENDAR_PERMISSIONS.MANAGE)
  updateEntry(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ZodBody(updateCalendarEntrySchema))
    body: ReturnType<typeof updateCalendarEntrySchema.parse>,
  ) {
    return this.calendar.updateEntry(tenant.tenantId!, id, body);
  }

  @Delete('entries/:id')
  @RequirePermissions(CALENDAR_PERMISSIONS.MANAGE)
  deleteEntry(
    @CurrentTenant() tenant: TenantContextData,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.calendar.deleteEntry(tenant.tenantId!, id);
  }
}
