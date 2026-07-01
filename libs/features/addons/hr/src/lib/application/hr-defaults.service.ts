import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';

@Injectable()
export class HrDefaultsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Soft-deletes duplicate employee rows for the same login or email within a tenant.
   */
  async deduplicateEmployees(tenantId: string) {
    const employees = await this.prisma.hrEmployee.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'asc' }],
    });

    const keepIds = new Set<string>();
    const seenUserIds = new Set<string>();
    const seenEmails = new Set<string>();

    for (const employee of employees) {
      const emailKey = employee.email?.trim().toLowerCase();
      const userKey = employee.userId ?? undefined;

      if (userKey && seenUserIds.has(userKey)) {
        continue;
      }
      if (emailKey && seenEmails.has(emailKey)) {
        continue;
      }

      keepIds.add(employee.id);
      if (userKey) {
        seenUserIds.add(userKey);
      }
      if (emailKey) {
        seenEmails.add(emailKey);
      }
    }

    const duplicateIds = employees
      .map((employee) => employee.id)
      .filter((id) => !keepIds.has(id));

    if (!duplicateIds.length) {
      return { removed: 0 };
    }

    await this.prisma.hrEmployee.updateMany({
      where: { id: { in: duplicateIds } },
      data: { deletedAt: new Date() },
    });

    return { removed: duplicateIds.length };
  }

  /**
   * Ensures the workspace owner has an employee profile linked to their login.
   * Idempotent — safe to run on every HR install / core-addon sync.
   */
  async ensureOwnerEmployee(tenantId: string) {
    await this.deduplicateEmployees(tenantId);

    const ownerMembership = await this.prisma.tenantMembership.findFirst({
      where: {
        tenantId,
        isOwner: true,
        deletedAt: null,
        status: 'active',
      },
      include: { user: true },
    });

    if (!ownerMembership?.user) {
      return null;
    }

    const user = ownerMembership.user;
    const email = user.email.toLowerCase();

    const existing = await this.prisma.hrEmployee.findFirst({
      where: {
        tenantId,
        deletedAt: null,
        OR: [
          { userId: user.id },
          { email: { equals: email, mode: 'insensitive' } },
        ],
      },
      orderBy: [{ userId: 'desc' }, { updatedAt: 'desc' }],
    });

    if (existing) {
      const data: {
        userId?: string;
        firstName?: string;
        lastName?: string;
        email?: string;
        jobTitle?: string;
        status?: 'active';
        notes?: string;
      } = {};

      if (!existing.userId) {
        data.userId = user.id;
      }
      if (!existing.firstName?.trim()) {
        data.firstName = user.firstName?.trim() || 'Admin';
      }
      if (!existing.lastName?.trim()) {
        data.lastName = user.lastName?.trim() || 'User';
      }
      if (!existing.email?.trim()) {
        data.email = user.email;
      }
      if (!existing.jobTitle?.trim()) {
        data.jobTitle = 'Super Administrator';
      }
      if (existing.status !== 'active') {
        data.status = 'active';
      }
      if (!existing.notes?.trim()) {
        data.notes =
          'Workspace owner with full tenant administrator privileges';
      }

      if (Object.keys(data).length === 0) {
        return existing;
      }

      return this.prisma.hrEmployee.update({
        where: { id: existing.id },
        data,
      });
    }

    return this.prisma.hrEmployee.create({
      data: {
        tenantId,
        userId: user.id,
        firstName: user.firstName?.trim() || 'Admin',
        lastName: user.lastName?.trim() || 'User',
        email: user.email,
        employeeNumber: 'EMP-001',
        jobTitle: 'Super Administrator',
        status: 'active',
        hireDate: new Date(),
        notes: 'Workspace owner with full tenant administrator privileges',
      },
    });
  }
}
