import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { API_PREFIX } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { listHrEmployeeMediaSchema } from '@saas/validation';
import { z } from 'zod';

@Injectable()
export class HrEmployeeProfileDataService {
  constructor(private readonly prisma: PrismaService) {}

  async listMedia(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    query: z.infer<typeof listHrEmployeeMediaSchema>,
    canManageHr: boolean,
  ) {
    await this.assertEmployeeAccess(
      tenantId,
      employeeId,
      viewerUserId,
      canManageHr,
    );

    const folderId = query.folderId ?? null;

    const folders = await this.prisma.hrEmployeeMediaFolder.findMany({
      where: {
        tenantId,
        employeeId,
        parentId: folderId,
      },
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { files: true, children: true } },
      },
    });

    const fileWhere = {
      tenantId,
      employeeId,
      folderId,
    };

    const [fileTotal, files] = await Promise.all([
      this.prisma.hrEmployeeMediaFile.count({ where: fileWhere }),
      this.prisma.hrEmployeeMediaFile.findMany({
        where: fileWhere,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const breadcrumbs = folderId
      ? await this.buildBreadcrumbs(tenantId, employeeId, folderId)
      : [];

    const legacyFiles =
      folderId === null && query.page === 1
        ? await this.legacyDocumentFiles(tenantId, employeeId)
        : [];

    return {
      breadcrumbs,
      folders: folders.map((folder) => ({
        id: folder.id,
        name: folder.name,
        parentId: folder.parentId,
        fileCount: folder._count.files,
        subfolderCount: folder._count.children,
      })),
      files: {
        data: [
          ...legacyFiles,
          ...files.map((file) => this.mediaFileToDto(file)),
        ],
        meta: {
          page: query.page,
          limit: query.limit,
          total: fileTotal + legacyFiles.length,
          totalPages:
            Math.ceil((fileTotal + legacyFiles.length) / query.limit) || 1,
        },
      },
    };
  }

  async listLeaveApplications(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    query: { page: number; limit: number },
    canManageHr: boolean,
  ) {
    await this.assertEmployeeAccess(
      tenantId,
      employeeId,
      viewerUserId,
      canManageHr,
    );

    const where = { tenantId, employeeId };

    const viewerEmployee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId: viewerUserId, deletedAt: null },
      select: { id: true },
    });

    const [total, rows] = await Promise.all([
      this.prisma.hrLeaveApplication.count({ where }),
      this.prisma.hrLeaveApplication.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          employee: {
            select: { firstName: true, lastName: true },
          },
          approver: {
            select: { firstName: true, lastName: true, email: true },
          },
        },
      }),
    ]);

    return {
      data: rows.map((row) => {
        const approverName = row.approver
          ? [row.approver.firstName, row.approver.lastName]
              .filter(Boolean)
              .join(' ') || row.approver.email
          : null;

        return {
          id: row.id,
          employeeId: row.employeeId,
          employeeName:
            `${row.employee.firstName} ${row.employee.lastName}`.trim(),
          leaveType: row.leaveType,
          startDate: row.startDate.toISOString().slice(0, 10),
          endDate: row.endDate.toISOString().slice(0, 10),
          days: Number(row.days),
          status: row.status,
          reason: row.reason,
          approvedByName: approverName,
          createdAt: row.createdAt.toISOString(),
          canCancel:
            row.status === 'pending' &&
            Boolean(viewerEmployee && viewerEmployee.id === row.employeeId),
        };
      }),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async listLeaveBalances(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    canManageHr: boolean,
  ) {
    await this.assertEmployeeAccess(
      tenantId,
      employeeId,
      viewerUserId,
      canManageHr,
    );

    const [employeeRow, leaveTypes, approvedApplications] = await Promise.all([
      this.prisma.hrEmployee.findFirst({
        where: { id: employeeId, tenantId, deletedAt: null },
        select: { id: true, firstName: true, lastName: true },
      }),
      this.prisma.hrLeaveType.findMany({
        where: { tenantId, isActive: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.hrLeaveApplication.findMany({
        where: { tenantId, employeeId, status: 'approved' },
        select: { leaveType: true, days: true },
      }),
    ]);

    if (!employeeRow) {
      throw new NotFoundException('Employee not found');
    }

    const usedDays = new Map<string, number>();
    for (const application of approvedApplications) {
      usedDays.set(
        application.leaveType,
        (usedDays.get(application.leaveType) ?? 0) + Number(application.days),
      );
    }

    const employeeName =
      `${employeeRow.firstName} ${employeeRow.lastName}`.trim();

    return leaveTypes.map((leaveType) => {
      const allocatedDays = Number(leaveType.defaultDays);
      const used = usedDays.get(leaveType.name) ?? 0;

      return {
        employeeId: employeeRow.id,
        employeeName,
        leaveType: leaveType.name,
        allocatedDays,
        usedDays: used,
        remainingDays: Math.max(allocatedDays - used, 0),
      };
    });
  }

  async listPayslips(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    query: { page: number; limit: number },
    canManageHr: boolean,
  ) {
    await this.assertEmployeeAccess(
      tenantId,
      employeeId,
      viewerUserId,
      canManageHr,
    );

    const where = { tenantId, employeeId };

    const [total, rows] = await Promise.all([
      this.prisma.hrPayslip.count({ where }),
      this.prisma.hrPayslip.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { payDate: 'desc' },
      }),
    ]);

    return {
      data: rows.map((row) => ({
        id: row.id,
        periodStart: row.periodStart.toISOString().slice(0, 10),
        periodEnd: row.periodEnd.toISOString().slice(0, 10),
        payDate: row.payDate.toISOString().slice(0, 10),
        grossAmount: Number(row.grossAmount),
        netAmount: Number(row.netAmount),
        currency: row.currency,
        status: row.status,
        reference: row.reference,
        createdAt: row.createdAt.toISOString(),
      })),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  private async assertEmployeeAccess(
    tenantId: string,
    employeeId: string,
    viewerUserId: string,
    canManageHr: boolean,
  ) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id: employeeId, tenantId, deletedAt: null },
      select: { id: true, userId: true },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const isSelf = Boolean(employee.userId && employee.userId === viewerUserId);
    if (!isSelf && !canManageHr) {
      throw new ForbiddenException(
        'You can only view this data for your own employee profile',
      );
    }

    return employee;
  }

  private async buildBreadcrumbs(
    tenantId: string,
    employeeId: string,
    folderId: string,
  ) {
    const crumbs: { id: string; name: string }[] = [];
    let currentId: string | null = folderId;

    for (let depth = 0; depth < 20 && currentId; depth += 1) {
      const row: {
        id: string;
        name: string;
        parentId: string | null;
      } | null = await this.prisma.hrEmployeeMediaFolder.findFirst({
        where: { id: currentId, tenantId, employeeId },
        select: { id: true, name: true, parentId: true },
      });
      if (!row) {
        break;
      }
      crumbs.unshift({ id: row.id, name: row.name });
      currentId = row.parentId;
    }

    return crumbs;
  }

  private async legacyDocumentFiles(tenantId: string, employeeId: string) {
    const documents = await this.prisma.hrEmployeeDocument.findMany({
      where: { tenantId, employeeId },
      orderBy: { createdAt: 'desc' },
    });

    return documents.map((document) => ({
      id: document.id,
      fileName: document.fileName,
      url: `/${API_PREFIX}/uploads/hr-employees/${document.filePath.replace(/\\/g, '/')}`,
      mimeType: document.mimeType,
      fileSize: document.fileSize,
      folderId: null,
      source: 'hr_document' as const,
      documentType: document.type,
      createdAt: document.createdAt.toISOString(),
    }));
  }

  private mediaFileToDto(file: {
    id: string;
    fileName: string;
    filePath: string;
    mimeType: string | null;
    fileSize: number | null;
    folderId: string | null;
    createdAt: Date;
  }) {
    return {
      id: file.id,
      fileName: file.fileName,
      url: `/${API_PREFIX}/uploads/hr-employees/${file.filePath.replace(/\\/g, '/')}`,
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      folderId: file.folderId,
      source: 'media' as const,
      documentType: null,
      createdAt: file.createdAt.toISOString(),
    };
  }
}
