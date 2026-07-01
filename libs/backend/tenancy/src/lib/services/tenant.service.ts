import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TenantStatus } from '@saas/constants';
import { Prisma, PrismaService } from '@saas/database';
import { UpdateTenantSettingsInput } from '@saas/validation';

export interface ResolvedTenant {
  id: string;
  slug: string;
  name: string;
  status: TenantStatus;
  config: Record<string, unknown>;
  branding: Record<string, unknown>;
  trialEndsAt: Date | null;
}

export interface TenantSettingsResponse {
  name: string;
  slug: string;
  branding: {
    tagline?: string;
    primaryColor?: string;
    logoUrl?: string;
    faviconUrl?: string;
  };
  profile: {
    legalName?: string;
    supportEmail?: string;
    supportPhone?: string;
    websiteUrl?: string;
    address?: string;
    timezone?: string;
  };
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string;
    ogImageUrl?: string;
    allowIndexing?: boolean;
  };
  payments: {
    enabled?: boolean;
    paystackPublicKey?: string;
    hasSecretKey?: boolean;
  };
}

@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<ResolvedTenant | null> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, deletedAt: null },
    });

    if (!tenant) {
      return null;
    }

    return this.toResolvedTenant(tenant);
  }

  async resolveById(id: string): Promise<ResolvedTenant> {
    const tenant = await this.findById(id);
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    this.assertTenantAccessible(tenant);
    return tenant;
  }

  async findBySlug(slug: string): Promise<ResolvedTenant | null> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { slug: slug.toLowerCase(), deletedAt: null },
    });

    if (!tenant) {
      return null;
    }

    return this.toResolvedTenant(tenant);
  }

  async resolveForRequest(slug: string): Promise<ResolvedTenant> {
    const tenant = await this.findBySlug(slug);
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    this.assertTenantAccessible(tenant);
    return tenant;
  }

  async verifyMembership(userId: string, tenantId: string): Promise<boolean> {
    const membership = await this.prisma.tenantMembership.findFirst({
      where: {
        userId,
        tenantId,
        status: 'active',
        deletedAt: null,
      },
    });

    return Boolean(membership);
  }

  async getSettings(tenantId: string): Promise<TenantSettingsResponse> {
    const tenant = await this.resolveById(tenantId);
    return this.toSettingsResponse(tenant);
  }

  async updateSettings(
    tenantId: string,
    input: UpdateTenantSettingsInput,
  ): Promise<TenantSettingsResponse> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, deletedAt: null },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const data: {
      name?: string;
      branding?: Record<string, unknown>;
      config?: Record<string, unknown>;
    } = {};

    if (input.name) {
      data.name = input.name.trim();
    }

    if (input.branding) {
      const current = (tenant.branding as Record<string, unknown>) ?? {};
      data.branding = {
        ...current,
        ...this.cleanOptionalStrings(input.branding),
      };
    }

    if (input.profile || input.seo || input.payments) {
      const currentConfig = (tenant.config as Record<string, unknown>) ?? {};
      const nextConfig = { ...currentConfig };

      if (input.profile) {
        nextConfig.profile = {
          ...((currentConfig.profile as Record<string, unknown>) ?? {}),
          ...this.cleanOptionalStrings(input.profile),
        };
      }

      if (input.seo) {
        nextConfig.seo = {
          ...((currentConfig.seo as Record<string, unknown>) ?? {}),
          ...this.cleanOptionalStrings(input.seo),
        };
      }

      if (input.payments) {
        const currentPayments =
          (currentConfig.payments as Record<string, unknown>) ?? {};
        const nextPayments: Record<string, unknown> = {
          ...currentPayments,
          ...this.cleanOptionalStrings({
            enabled: input.payments.enabled,
            paystackPublicKey: input.payments.paystackPublicKey,
          }),
        };

        if (input.payments.paystackSecretKey !== undefined) {
          const secret = input.payments.paystackSecretKey?.trim() ?? '';
          if (secret) {
            nextPayments.paystackSecretKey = secret;
          } else {
            delete nextPayments.paystackSecretKey;
          }
        }

        nextConfig.payments = nextPayments;
      }

      data.config = nextConfig;
    }

    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...data,
        branding: data.branding as Prisma.InputJsonValue | undefined,
        config: data.config as Prisma.InputJsonValue | undefined,
      },
    });

    return this.toSettingsResponse(this.toResolvedTenant(updated));
  }

  private toSettingsResponse(tenant: ResolvedTenant): TenantSettingsResponse {
    const config = tenant.config ?? {};
    const branding = tenant.branding ?? {};
    const profile = (config.profile as Record<string, unknown>) ?? {};
    const seo = (config.seo as Record<string, unknown>) ?? {};
    const payments = (config.payments as Record<string, unknown>) ?? {};

    return {
      name: tenant.name,
      slug: tenant.slug,
      branding: {
        tagline: this.asString(branding.tagline),
        primaryColor: this.asString(branding.primaryColor),
        logoUrl: this.asString(branding.logoUrl),
        faviconUrl: this.asString(branding.faviconUrl),
      },
      profile: {
        legalName: this.asString(profile.legalName),
        supportEmail: this.asString(profile.supportEmail),
        supportPhone: this.asString(profile.supportPhone),
        websiteUrl: this.asString(profile.websiteUrl),
        address: this.asString(profile.address),
        timezone: this.asString(profile.timezone),
      },
      seo: {
        metaTitle: this.asString(seo.metaTitle),
        metaDescription: this.asString(seo.metaDescription),
        keywords: this.asString(seo.keywords),
        ogImageUrl: this.asString(seo.ogImageUrl),
        allowIndexing:
          typeof seo.allowIndexing === 'boolean' ? seo.allowIndexing : true,
      },
      payments: {
        enabled:
          typeof payments.enabled === 'boolean' ? payments.enabled : false,
        paystackPublicKey: this.asString(payments.paystackPublicKey),
        hasSecretKey: Boolean(this.asString(payments.paystackSecretKey)),
      },
    };
  }

  async resolveTenantPaymentCredentials(tenantId: string) {
    const tenant = await this.resolveById(tenantId);
    return this.readPaymentCredentials(tenant.config);
  }

  readPaymentCredentials(config: Record<string, unknown>) {
    const payments = (config.payments as Record<string, unknown>) ?? {};
    const publicKey = this.asString(payments.paystackPublicKey);
    const secretKey = this.asString(payments.paystackSecretKey);
    const enabled =
      typeof payments.enabled === 'boolean' ? payments.enabled : false;

    return {
      enabled,
      publicKey,
      secretKey,
      configured: Boolean(
        enabled && publicKey && secretKey && publicKey.startsWith('pk_'),
      ),
    };
  }

  private asString(value: unknown): string | undefined {
    return typeof value === 'string' ? value : undefined;
  }

  private cleanOptionalStrings<T extends Record<string, unknown>>(value: T): T {
    const cleaned = { ...value };

    for (const [key, entry] of Object.entries(cleaned)) {
      if (typeof entry === 'string' && entry.trim() === '') {
        cleaned[key as keyof T] = undefined as T[keyof T];
      }
    }

    return cleaned;
  }

  private assertTenantAccessible(tenant: ResolvedTenant): void {
    if (tenant.status === TenantStatus.Suspended) {
      throw new ForbiddenException('This account has been suspended');
    }

    if (tenant.status === TenantStatus.Cancelled) {
      throw new ForbiddenException('This account has been cancelled');
    }

    if (
      tenant.status === TenantStatus.Trial &&
      tenant.trialEndsAt &&
      tenant.trialEndsAt < new Date()
    ) {
      throw new ForbiddenException('Trial period has expired');
    }
  }

  private toResolvedTenant(tenant: {
    id: string;
    slug: string;
    name: string;
    status: string;
    config: unknown;
    branding: unknown;
    trialEndsAt: Date | null;
  }): ResolvedTenant {
    return {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      status: tenant.status as TenantStatus,
      config: (tenant.config as Record<string, unknown>) ?? {},
      branding: (tenant.branding as Record<string, unknown>) ?? {},
      trialEndsAt: tenant.trialEndsAt,
    };
  }
}
