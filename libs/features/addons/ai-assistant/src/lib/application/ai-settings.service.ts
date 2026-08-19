import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@saas/config';
import { AI_DEFAULT_MODELS, resolveAiModel } from '@saas/constants';
import { PrismaService } from '@saas/database';
import type { UpdateAiSettingsInput } from '@saas/validation';

type AiProvider = keyof typeof AI_DEFAULT_MODELS;

@Injectable()
export class AiSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<EnvConfig, true>,
  ) {}

  resolveActiveProvider(settings?: { provider: string; model: string }) {
    const envProvider = this.config.get('AI_DEFAULT_PROVIDER', { infer: true });
    const provider: AiProvider = isAiProvider(envProvider) ? envProvider : 'openai';
    const requestedModel =
      settings?.provider === provider ? settings.model : AI_DEFAULT_MODELS[provider];

    return {
      provider,
      model: resolveAiModel(provider, requestedModel),
    };
  }

  async getOrCreate(tenantId: string) {
    const existing = await this.prisma.aiTenantSettings.findUnique({
      where: { tenantId },
    });
    const defaults = this.resolveActiveProvider(existing ?? undefined);

    if (!existing) {
      return this.prisma.aiTenantSettings.create({
        data: {
          tenantId,
          provider: defaults.provider,
          model: defaults.model,
        },
      });
    }

    if (
      existing.provider !== defaults.provider ||
      existing.model !== defaults.model
    ) {
      return this.prisma.aiTenantSettings.update({
        where: { tenantId },
        data: {
          provider: defaults.provider,
          model: defaults.model,
        },
      });
    }

    return existing;
  }

  async toDto(tenantId: string) {
    const settings = await this.getOrCreate(tenantId);
    return {
      enabled: settings.enabled,
      provider: settings.provider,
      model: settings.model,
      monthlyRequestLimit: settings.monthlyRequestLimit,
      monthlyTokenLimit: settings.monthlyTokenLimit,
      requireConfirmationForWrite: settings.requireConfirmationForWrite,
      requireConfirmationForSensitive: settings.requireConfirmationForSensitive,
      allowDestructiveActions: settings.allowDestructiveActions,
      allowedTools: Array.isArray(settings.allowedTools)
        ? (settings.allowedTools as string[])
        : [],
      retentionDays: settings.retentionDays,
    };
  }

  async update(tenantId: string, input: UpdateAiSettingsInput) {
    await this.getOrCreate(tenantId);
    return this.prisma.aiTenantSettings.update({
      where: { tenantId },
      data: {
        enabled: input.enabled,
        provider: input.provider,
        model: input.model,
        monthlyRequestLimit: input.monthlyRequestLimit,
        monthlyTokenLimit: input.monthlyTokenLimit,
        requireConfirmationForWrite: input.requireConfirmationForWrite,
        requireConfirmationForSensitive: input.requireConfirmationForSensitive,
        allowDestructiveActions: input.allowDestructiveActions,
        allowedTools: input.allowedTools,
        retentionDays: input.retentionDays,
      },
    });
  }
}

function isAiProvider(value: string | undefined): value is AiProvider {
  return Boolean(value && value in AI_DEFAULT_MODELS);
}
