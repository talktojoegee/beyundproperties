import { AI_ACTION_CLASSIFICATIONS } from '@saas/constants';
import { AiPermissionGuardService } from './ai-permission-guard.service';
import type { AiRegisteredTool, AiRequestContext } from '../domain/ai.types';

function makeTool(overrides: Partial<AiRegisteredTool> = {}): AiRegisteredTool {
  return {
    name: 'get_invoice',
    description: 'test',
    classification: AI_ACTION_CLASSIFICATIONS.READ,
    requiredPermissions: ['crm:read'],
    requiredAddon: 'crm',
    inputSchema: {},
    handler: async () => ({}),
    ...overrides,
  };
}

function makeContext(
  overrides: Partial<AiRequestContext> = {},
): AiRequestContext {
  return {
    tenantId: 'tenant-a',
    tenantName: 'Acme',
    membershipId: 'member-1',
    userId: 'user-1',
    userName: 'Ada',
    email: 'ada@example.com',
    permissions: ['crm:read'],
    roleSlugs: ['manager'],
    departmentId: null,
    departmentName: null,
    employeeId: null,
    currentModule: 'crm',
    currentRecordType: null,
    currentRecordId: null,
    currency: 'NGN',
    country: 'NG',
    ...overrides,
  };
}

describe('AiPermissionGuardService', () => {
  const roles = {
    hasPermissions: jest.fn(),
  };
  const settings = {
    getOrCreate: jest.fn(),
  };
  const guard = new AiPermissionGuardService(roles as never, settings as never);

  beforeEach(() => {
    jest.resetAllMocks();
    settings.getOrCreate.mockResolvedValue({
      enabled: true,
      allowedTools: [],
      allowDestructiveActions: false,
      requireConfirmationForWrite: true,
      requireConfirmationForSensitive: true,
    });
    roles.hasPermissions.mockResolvedValue(true);
  });

  it('rejects tools when the assistant is disabled', async () => {
    settings.getOrCreate.mockResolvedValue({
      enabled: false,
      allowedTools: [],
      allowDestructiveActions: false,
    });

    await expect(
      guard.assertToolAllowed(makeTool(), makeContext(), ['crm']),
    ).rejects.toThrow('disabled');
  });

  it('rejects tools that require an uninstalled addon', async () => {
    await expect(
      guard.assertToolAllowed(makeTool(), makeContext(), ['leave']),
    ).rejects.toThrow('addon');
  });

  it('rejects tools when the user lacks permissions', async () => {
    roles.hasPermissions.mockResolvedValue(false);

    await expect(
      guard.assertToolAllowed(makeTool(), makeContext(), ['crm']),
    ).rejects.toThrow('permission');
  });

  it('allows authorized tenant-scoped tool use', async () => {
    await expect(
      guard.assertToolAllowed(makeTool(), makeContext(), ['crm']),
    ).resolves.toBeUndefined();
  });

  it('blocks destructive tools when the tenant policy forbids them', async () => {
    await expect(
      guard.assertToolAllowed(
        makeTool({
          name: 'delete_invoice',
          classification: AI_ACTION_CLASSIFICATIONS.DESTRUCTIVE,
        }),
        makeContext(),
        ['crm'],
      ),
    ).rejects.toThrow('Destructive');
  });
});
