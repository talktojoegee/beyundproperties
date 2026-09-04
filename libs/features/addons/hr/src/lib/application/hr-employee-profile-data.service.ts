import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ObjectStorageService, PrismaService } from '@saas/database';
import {
  calculateLeaveBalance,
  isLeaveTypeApplicableToEmployee,
} from '@saas/utils';
import { listHrEmployeeMediaSchema } from '@saas/validation';
import { z } from 'zod';
import { buildPayslipPdf } from './hr-payslip-pdf.builder';

@Injectable()
export class HrEmployeeProfileDataService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly objectStorage: ObjectStorageService,
  ) {}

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

    const [employeeRow, leaveTypes, applications] = await Promise.all([
      this.prisma.hrEmployee.findFirst({
        where: { id: employeeId, tenantId, deletedAt: null },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          gender: true,
          hireDate: true,
        },
      }),
      this.prisma.hrLeaveType.findMany({
        where: { tenantId, isActive: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.hrLeaveApplication.findMany({
        where: {
          tenantId,
          employeeId,
          status: { in: ['pending', 'approved'] },
        },
        select: { leaveType: true, days: true, status: true },
      }),
    ]);

    if (!employeeRow) {
      throw new NotFoundException('Employee not found');
    }

    const employeeName =
      `${employeeRow.firstName} ${employeeRow.lastName}`.trim();
    const profile = {
      gender: employeeRow.gender,
      hireDate: employeeRow.hireDate,
    };
    const usage = applications.map((application) => ({
      leaveType: application.leaveType,
      days: Number(application.days),
      status: application.status as 'pending' | 'approved',
    }));

    return leaveTypes
      .filter((leaveType) =>
        isLeaveTypeApplicableToEmployee(
          {
            genderApplicability: leaveType.genderApplicability,
          },
          employeeRow.gender,
        ),
      )
      .map((leaveType) => {
        const balance = calculateLeaveBalance(
          {
            name: leaveType.name,
            defaultDays: Number(leaveType.defaultDays),
            isAccruable: leaveType.isAccruable,
            genderApplicability: leaveType.genderApplicability,
            accrualFrequency: leaveType.accrualFrequency,
            accrualDays:
              leaveType.accrualDays == null
                ? null
                : Number(leaveType.accrualDays),
          },
          profile,
          usage,
        );

        return {
          employeeId: employeeRow.id,
          employeeName,
          leaveType: balance.leaveType,
          allocatedDays: balance.allocatedDays,
          usedDays: balance.usedDays,
          pendingDays: balance.pendingDays,
          remainingDays: balance.remainingDays,
          isAccruable: balance.isAccruable,
          genderApplicability: balance.genderApplicability,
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
        payeAmount: Number(row.payeAmount ?? 0),
        pensionEmployee: Number(row.pensionEmployee ?? 0),
        pensionEmployer: Number(row.pensionEmployer ?? 0),
        nhfAmount: Number(row.nhfAmount ?? 0),
        nhisAmount: Number(row.nhisAmount ?? 0),
        rentRelief: Number(row.rentRelief ?? 0),
        taxableIncome: Number(row.taxableIncome ?? 0),
        breakdown: row.breakdown,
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

  async getPayslipPdf(
    tenantId: string,
    employeeId: string,
    payslipId: string,
    viewerUserId: string,
    canManageHr: boolean,
  ) {
    await this.assertEmployeeAccess(
      tenantId,
      employeeId,
      viewerUserId,
      canManageHr,
    );

    const [payslip, tenant] = await Promise.all([
      this.prisma.hrPayslip.findFirst({
        where: { id: payslipId, tenantId, employeeId },
        include: {
          employee: {
            select: {
              firstName: true,
              lastName: true,
              employeeNumber: true,
              jobTitle: true,
              bankName: true,
              accountName: true,
              accountNumber: true,
              department: { select: { name: true } },
            },
          },
        },
      }),
      this.prisma.tenant.findFirst({
        where: { id: tenantId, deletedAt: null },
        select: { name: true },
      }),
    ]);

    if (!payslip) {
      throw new NotFoundException('Payslip not found');
    }

    const employeeName =
      `${payslip.employee.firstName} ${payslip.employee.lastName}`.trim();
    const payDateLabel = payslip.payDate.toISOString().slice(0, 10);
    const buffer = await buildPayslipPdf({
      tenantName: tenant?.name ?? 'Payslip',
      employeeName,
      employeeNumber: payslip.employee.employeeNumber,
      departmentName: payslip.employee.department?.name ?? null,
      jobTitle: payslip.employee.jobTitle,
      periodStart: payslip.periodStart,
      periodEnd: payslip.periodEnd,
      payDate: payslip.payDate,
      status: payslip.status,
      reference: payslip.reference,
      currency: payslip.currency,
      grossAmount: Number(payslip.grossAmount),
      netAmount: Number(payslip.netAmount),
      taxableIncome: Number(payslip.taxableIncome ?? 0),
      payeAmount: Number(payslip.payeAmount ?? 0),
      pensionEmployee: Number(payslip.pensionEmployee ?? 0),
      pensionEmployer: Number(payslip.pensionEmployer ?? 0),
      nhfAmount: Number(payslip.nhfAmount ?? 0),
      nhisAmount: Number(payslip.nhisAmount ?? 0),
      rentRelief: Number(payslip.rentRelief ?? 0),
      bankName: payslip.employee.bankName,
      accountName: payslip.employee.accountName,
      accountNumber: payslip.employee.accountNumber,
    });

    const slug = employeeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return {
      pdf: buffer.toString('base64'),
      filename: `payslip-${slug || 'employee'}-${payDateLabel}.pdf`,
      contentType: 'application/pdf',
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
      url: this.objectStorage.resolveFileUrl(document.filePath, 'hr-employees'),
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
      url: this.objectStorage.resolveFileUrl(file.filePath, 'hr-employees'),
      mimeType: file.mimeType,
      fileSize: file.fileSize,
      folderId: file.folderId,
      source: 'media' as const,
      documentType: null,
      createdAt: file.createdAt.toISOString(),
    };
  }
}
