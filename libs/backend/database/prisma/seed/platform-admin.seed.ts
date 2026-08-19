import { SYSTEM_ROLES } from '@saas/constants';
import { Prisma } from '../../src/generated/prisma/client';
import { PasswordService } from '../../../auth/src/lib/application/password.service';

export async function seedPlatformAdminUser(
  tx: Prisma.TransactionClient,
): Promise<void> {
  const email = process.env['PLATFORM_ADMIN_EMAIL'] ?? 'admin@saasproperties.com';
  const password = process.env['PLATFORM_ADMIN_PASSWORD'] ?? 'admin123';

  const existing = await tx.adminUser.findUnique({ where: { email } });
  if (!existing) {
    const passwordService = new PasswordService();
    const passwordHash = await passwordService.hash(password);
    const admin = await tx.adminUser.create({
      data: {
        email,
        passwordHash,
        firstName: 'Platform',
        lastName: 'Admin',
        status: 'active',
      },
    });

    const platformRole = await tx.role.findFirst({
      where: { tenantId: null, isSystem: true, slug: SYSTEM_ROLES.PLATFORM_ADMIN },
    });

    if (platformRole) {
      await tx.adminUserRole.create({
        data: { adminUserId: admin.id, roleId: platformRole.id },
      });
    }
  }
}

