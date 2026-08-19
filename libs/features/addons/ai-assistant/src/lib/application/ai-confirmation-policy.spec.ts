import { AI_ACTION_CLASSIFICATIONS } from '@saas/constants';
import { requiresToolConfirmation } from './ai-confirmation-policy';

describe('requiresToolConfirmation', () => {
  const settings = {
    requireConfirmationForWrite: true,
    requireConfirmationForSensitive: true,
    allowDestructiveActions: false,
  };

  it('does not require confirmation for read tools', () => {
    expect(
      requiresToolConfirmation(
        { classification: AI_ACTION_CLASSIFICATIONS.READ },
        settings,
      ),
    ).toBe(false);
  });

  it('does not require confirmation for prepare tools', () => {
    expect(
      requiresToolConfirmation(
        { classification: AI_ACTION_CLASSIFICATIONS.PREPARE },
        settings,
      ),
    ).toBe(false);
  });

  it('requires confirmation for write tools when configured', () => {
    expect(
      requiresToolConfirmation(
        { classification: AI_ACTION_CLASSIFICATIONS.WRITE },
        settings,
      ),
    ).toBe(true);
  });

  it('requires confirmation for sensitive tools when configured', () => {
    expect(
      requiresToolConfirmation(
        { classification: AI_ACTION_CLASSIFICATIONS.SENSITIVE },
        settings,
      ),
    ).toBe(true);
  });

  it('requires confirmation when a tool opts in', () => {
    expect(
      requiresToolConfirmation(
        {
          classification: AI_ACTION_CLASSIFICATIONS.READ,
          confirmationRequired: true,
        },
        settings,
      ),
    ).toBe(true);
  });
});
