import { ForbiddenException, Injectable } from '@nestjs/common';
import { AI_ACTION_CLASSIFICATIONS } from '@saas/constants';
import { RoleService } from '@saas/permissions';
import type { AiRegisteredTool, AiRequestContext, AiToolContext } from '../domain/ai.types';
import { requiresToolConfirmation } from './ai-confirmation-policy';
import { AiSettingsService } from './ai-settings.service';

@Injectable()
export class AiPermissionGuardService {
  constructor(
    private readonly roles: RoleService,
    private readonly settings: AiSettingsService,
  ) {}

  toToolContext(context: AiRequestContext): AiToolContext {
    return {
      tenantId: context.tenantId,
      membershipId: context.membershipId,
      userId: context.userId,
      permissions: context.permissions,
      roleSlugs: context.roleSlugs,
      departmentId: context.departmentId,
      employeeId: context.employeeId,
    };
  }

  async assertToolAllowed(
    tool: AiRegisteredTool,
    context: AiRequestContext,
    tenantAddons: string[],
  ) {
    const settings = await this.settings.getOrCreate(context.tenantId);

    if (!settings.enabled) {
      throw new ForbiddenException('AI assistant is disabled for this organization');
    }

    if (
      tool.classification === AI_ACTION_CLASSIFICATIONS.DESTRUCTIVE &&
      !settings.allowDestructiveActions
    ) {
      throw new ForbiddenException('Destructive AI actions are disabled');
    }

    const allowedTools = Array.isArray(settings.allowedTools)
      ? (settings.allowedTools as string[])
      : [];

    if (allowedTools.length > 0 && !allowedTools.includes(tool.name)) {
      throw new ForbiddenException(`Tool "${tool.name}" is not enabled`);
    }

    if (tool.requiredAddon && !tenantAddons.includes(tool.requiredAddon)) {
      throw new ForbiddenException(
        `The "${tool.requiredAddon}" addon is required for this action`,
      );
    }

    if (tool.requiredPermissions.length === 0) {
      return;
    }

    const allowed = await this.roles.hasPermissions(
      context.membershipId,
      tool.requiredPermissions,
      'all',
    );

    if (!allowed) {
      throw new ForbiddenException(
        `You do not have permission to use "${tool.name}"`,
      );
    }
  }

  requiresConfirmation(
    tool: AiRegisteredTool,
    settings: Awaited<ReturnType<AiSettingsService['getOrCreate']>>,
  ) {
    return requiresToolConfirmation(tool, settings);
  }
}
