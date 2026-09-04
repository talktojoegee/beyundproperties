import { Injectable } from '@nestjs/common';
import { DEFAULT_LEAVE_TYPES } from '@saas/constants';
import { PrismaService } from '@saas/database';

@Injectable()
export class LeaveDefaultsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureLeaveTypes(tenantId: string) {
    const existing = await this.prisma.hrLeaveType.count({
      where: { tenantId },
    });

    if (existing > 0) {
      return { seeded: 0 };
    }

    await this.prisma.hrLeaveType.createMany({
      data: DEFAULT_LEAVE_TYPES.map((item) => ({
        tenantId,
        name: item.name,
        defaultDays: item.defaultDays,
        isPaid: item.isPaid,
        isActive: true,
        isAccruable: item.isAccruable,
        genderApplicability: item.genderApplicability,
        accrualFrequency: item.accrualFrequency,
        accrualDays: item.accrualDays,
      })),
    });

    return { seeded: DEFAULT_LEAVE_TYPES.length };
  }
}
