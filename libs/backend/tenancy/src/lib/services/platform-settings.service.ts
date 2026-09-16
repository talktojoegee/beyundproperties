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
      logoUrl: row.logoUrl,
      faviconUrl: row.faviconUrl,
      ogImageUrl: row.ogImageUrl,
      metaTitle: row.metaTitle,
      metaDescription: row.metaDescription,
      keywords: row.keywords,
      allowIndexing: row.allowIndexing,
      contactPhone: row.contactPhone,
      contactEmail: row.contactEmail,
      contactAddress: row.contactAddress,
      socialTwitter: row.socialTwitter,
      socialFacebook: row.socialFacebook,
      socialInstagram: row.socialInstagram,
      socialLinkedIn: row.socialLinkedIn,
      socialYoutube: row.socialYoutube,
      socialWhatsapp: row.socialWhatsapp,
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
        ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
        ...(input.faviconUrl !== undefined
          ? { faviconUrl: input.faviconUrl }
          : {}),
        ...(input.ogImageUrl !== undefined
          ? { ogImageUrl: input.ogImageUrl }
          : {}),
        ...(input.metaTitle !== undefined
          ? { metaTitle: input.metaTitle }
          : {}),
        ...(input.metaDescription !== undefined
          ? { metaDescription: input.metaDescription }
          : {}),
        ...(input.keywords !== undefined ? { keywords: input.keywords } : {}),
        ...(input.allowIndexing !== undefined
          ? { allowIndexing: input.allowIndexing }
          : {}),
        ...(input.contactPhone !== undefined
          ? { contactPhone: input.contactPhone }
          : {}),
        ...(input.contactEmail !== undefined
          ? { contactEmail: input.contactEmail }
          : {}),
        ...(input.contactAddress !== undefined
          ? { contactAddress: input.contactAddress }
          : {}),
        ...(input.socialTwitter !== undefined
          ? { socialTwitter: input.socialTwitter }
          : {}),
        ...(input.socialFacebook !== undefined
          ? { socialFacebook: input.socialFacebook }
          : {}),
        ...(input.socialInstagram !== undefined
          ? { socialInstagram: input.socialInstagram }
          : {}),
        ...(input.socialLinkedIn !== undefined
          ? { socialLinkedIn: input.socialLinkedIn }
          : {}),
        ...(input.socialYoutube !== undefined
          ? { socialYoutube: input.socialYoutube }
          : {}),
        ...(input.socialWhatsapp !== undefined
          ? { socialWhatsapp: input.socialWhatsapp }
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
