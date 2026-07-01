import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';

@Injectable()
export class HrStatsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(tenantId: string) {
    const [
      totalEmployees,
      activeEmployees,
      totalDepartments,
      activeDepartments,
      statusGroups,
      employees,
      departments,
    ] = await Promise.all([
      this.prisma.hrEmployee.count({
        where: { tenantId, deletedAt: null },
      }),
      this.prisma.hrEmployee.count({
        where: { tenantId, deletedAt: null, status: 'active' },
      }),
      this.prisma.hrDepartment.count({
        where: { tenantId, deletedAt: null },
      }),
      this.prisma.hrDepartment.count({
        where: { tenantId, deletedAt: null, isActive: true },
      }),
      this.prisma.hrEmployee.groupBy({
        by: ['status'],
        where: { tenantId, deletedAt: null },
        _count: { _all: true },
      }),
      this.prisma.hrEmployee.findMany({
        where: { tenantId, deletedAt: null },
        select: { departmentId: true, status: true },
      }),
      this.prisma.hrDepartment.findMany({
        where: { tenantId, deletedAt: null },
        select: { id: true, name: true },
      }),
    ]);

    const statusBreakdown = statusGroups.map((group) => ({
      status: group.status,
      count: group._count._all,
    }));
    const departmentStats = new Map<
      string,
      {
        departmentId: string | null;
        departmentName: string;
        onLeaveCount: number;
        activeCount: number;
        totalCount: number;
      }
    >();

    const unassignedKey = '__unassigned__';
    departmentStats.set(unassignedKey, {
      departmentId: null,
      departmentName: 'Unassigned',
      onLeaveCount: 0,
      activeCount: 0,
      totalCount: 0,
    });

    for (const department of departments) {
      departmentStats.set(department.id, {
        departmentId: department.id,
        departmentName: department.name,
        onLeaveCount: 0,
        activeCount: 0,
        totalCount: 0,
      });
    }

    for (const employee of employees) {
      const key = employee.departmentId ?? unassignedKey;
      const stats = departmentStats.get(key);
      if (!stats) {
        continue;
      }
      stats.totalCount += 1;
      if (employee.status === 'on_leave') {
        stats.onLeaveCount += 1;
      }
      if (employee.status === 'active') {
        stats.activeCount += 1;
      }
    }

    const leaveByDepartment = Array.from(departmentStats.values()).sort(
      (a, b) => a.departmentName.localeCompare(b.departmentName),
    );

    const employeesByDepartment = leaveByDepartment.map((item) => ({
      departmentId: item.departmentId,
      departmentName: item.departmentName,
      employeeCount: item.totalCount,
      activeCount: item.activeCount,
      onLeaveCount: item.onLeaveCount,
    }));

    return {
      totalEmployees,
      activeEmployees,
      totalDepartments,
      activeDepartments,
      statusBreakdown,
      leaveByDepartment,
      employeesByDepartment,
    };
  }

  async getStatusCounts(tenantId: string) {
    const groups = await this.prisma.hrEmployee.groupBy({
      by: ['status'],
      where: { tenantId, deletedAt: null },
      _count: { _all: true },
    });

    return groups.map((group) => ({
      status: group.status,
      count: group._count._all,
    }));
  }
}
