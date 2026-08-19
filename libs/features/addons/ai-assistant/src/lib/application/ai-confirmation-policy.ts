import { AI_ACTION_CLASSIFICATIONS } from '@saas/constants';
import type { AiRegisteredTool } from '../domain/ai.types';

export interface AiConfirmationPolicySettings {
  requireConfirmationForWrite: boolean;
  requireConfirmationForSensitive: boolean;
  allowDestructiveActions: boolean;
}

export function requiresToolConfirmation(
  tool: Pick<AiRegisteredTool, 'classification' | 'confirmationRequired'>,
  settings: AiConfirmationPolicySettings,
): boolean {
  if (tool.confirmationRequired) {
    return true;
  }

  if (
    tool.classification === AI_ACTION_CLASSIFICATIONS.SENSITIVE &&
    settings.requireConfirmationForSensitive
  ) {
    return true;
  }

  if (
    (tool.classification === AI_ACTION_CLASSIFICATIONS.WRITE ||
      tool.classification === AI_ACTION_CLASSIFICATIONS.DESTRUCTIVE) &&
    settings.requireConfirmationForWrite
  ) {
    return true;
  }

  return false;
}
