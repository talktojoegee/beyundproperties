import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CREATOR_FEATURE_FLAGS } from '@saas/constants';
import { PrismaService, Prisma } from '@saas/database';
import type {
  CreateCreatorAutomationInput,
  UpdateCreatorAutomationInput,
} from '@saas/validation';
import { ContentCreatorAuditService } from './content-creator-audit.service';
import { ContentCreatorDefaultsService } from './content-creator-defaults.service';
import { ContentCreatorSettingsService } from './content-creator-settings.service';

@Injectable()
export class ContentCreatorAutomationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: ContentCreatorDefaultsService,
    private readonly settings: ContentCreatorSettingsService,
    private readonly audit: ContentCreatorAuditService,
  ) {}

  async list(tenantId: string) {
    await this.defaults.ensureTenantDefaults(tenantId);
    const items = await this.prisma.creatorAutomation.findMany({
      where: { tenantId },
      orderBy: { updatedAt: 'desc' },
    });
    return { items: items.map((item) => this.mapAutomation(item)) };
  }

  async create(
    tenantId: string,
    membershipId: string | undefined,
    input: CreateCreatorAutomationInput,
  ) {
    await this.assertAutomationAllowed(
      tenantId,
      input.triggerType,
      input.actionType,
    );

    const automation = await this.prisma.creatorAutomation.create({
      data: {
        tenantId,
        name: input.name,
        description: input.description,
        triggerType: input.triggerType,
        actionType: input.actionType,
        conditions: (input.conditions ?? {}) as Prisma.InputJsonValue,
        actionConfig: (input.actionConfig ?? {}) as Prisma.InputJsonValue,
        isActive: input.isActive ?? true,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'automation_created',
      resourceType: 'creator_automation',
      resourceId: automation.id,
    });

    return this.mapAutomation(automation);
  }

  async update(
    tenantId: string,
    id: string,
    membershipId: string | undefined,
    input: UpdateCreatorAutomationInput,
  ) {
    const existing = await this.findOrThrow(tenantId, id);
    if (input.triggerType || input.actionType) {
      await this.assertAutomationAllowed(
        tenantId,
        input.triggerType ?? existing.triggerType,
        input.actionType ?? existing.actionType,
      );
    }

    const updated = await this.prisma.creatorAutomation.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description,
        triggerType: input.triggerType,
        actionType: input.actionType,
        conditions: input.conditions as Prisma.InputJsonValue | undefined,
        actionConfig: input.actionConfig as Prisma.InputJsonValue | undefined,
        isActive: input.isActive,
      },
    });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'automation_updated',
      resourceType: 'creator_automation',
      resourceId: id,
    });

    return this.mapAutomation(updated);
  }

  async remove(tenantId: string, id: string, membershipId: string | undefined) {
    await this.findOrThrow(tenantId, id);
    await this.prisma.creatorAutomation.delete({ where: { id } });

    await this.audit.log({
      tenantId,
      membershipId,
      action: 'automation_updated',
      resourceType: 'creator_automation',
      resourceId: id,
      details: { action: 'deleted' },
    });

    return { success: true };
  }

  private async assertAutomationAllowed(
    tenantId: string,
    triggerType: string,
    actionType: string,
  ) {
    const flags = await this.settings.getFeatureFlags(tenantId);
    const contentAutomations = Boolean(
      flags[CREATOR_FEATURE_FLAGS.CONTENT_AUTOMATIONS],
    );
    const dmAutomations = Boolean(flags[CREATOR_FEATURE_FLAGS.DM_AUTOMATIONS]);

    if (
      triggerType.startsWith('engagement_') &&
      !contentAutomations &&
      !dmAutomations
    ) {
      throw new BadRequestException(
        'Enable CONTENT_AUTOMATIONS or DM_AUTOMATIONS in settings first.',
      );
    }

    if (actionType === 'send_dm' && !dmAutomations) {
      throw new BadRequestException(
        'Enable DM_AUTOMATIONS in settings to create DM automations.',
      );
    }
  }

  private async findOrThrow(tenantId: string, id: string) {
    const automation = await this.prisma.creatorAutomation.findFirst({
      where: { id, tenantId },
    });
    if (!automation) {
      throw new NotFoundException('Automation not found.');
    }
    return automation;
  }

  private mapAutomation(automation: {
    id: string;
    name: string;
    description: string | null;
    triggerType: string;
    actionType: string;
    conditions: unknown;
    actionConfig: unknown;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: automation.id,
      name: automation.name,
      description: automation.description,
      triggerType: automation.triggerType,
      actionType: automation.actionType,
      conditions: automation.conditions,
      actionConfig: automation.actionConfig,
      isActive: automation.isActive,
      createdAt: automation.createdAt,
      updatedAt: automation.updatedAt,
    };
  }
}
