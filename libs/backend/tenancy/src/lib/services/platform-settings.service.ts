import { Injectable } from '@nestjs/common';
import {
  DEFAULT_PLATFORM_CURRENCY,
  PLATFORM_CURRENCIES,
  getPlatformCurrency,
  parsePlatformCurrency,
} from '@saas/constants';
import { PrismaService } from '@saas/database';
import { UpdatePlatformSettingsInput } from '@saas/validation';

const PLATFORM_CONFIG_ID = 'platform';

@Injectable()
export class PlatformSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    const row = await this.ensure();
    const currency = getPlatformCurrency(row.defaultCurrency);
    return {
      name: row.name,
      defaultCurrency: currency.code,
      defaultTimezone: row.defaultTimezone,
      currency,
      currencies: Object.values(PLATFORM_CURRENCIES),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async update(input: UpdatePlatformSettingsInput) {
    await this.ensure();
    await this.prisma.platformConfig.update({
      where: { id: PLATFORM_CONFIG_ID },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.defaultCurrency
          ? { defaultCurrency: parsePlatformCurrency(input.defaultCurrency) }
          : {}),
        ...(input.defaultTimezone
          ? { defaultTimezone: input.defaultTimezone }
          : {}),
      },
    });
    return this.get();
  }

  private async ensure() {
    const existing = await this.prisma.platformConfig.findUnique({
      where: { id: PLATFORM_CONFIG_ID },
    });
    if (existing) {
      return existing;
    }
    return this.prisma.platformConfig.create({
      data: {
        id: PLATFORM_CONFIG_ID,
        name: 'Workspace Engine',
        defaultCurrency: DEFAULT_PLATFORM_CURRENCY,
        defaultTimezone: 'Africa/Lagos',
      },
    });
  }
}
