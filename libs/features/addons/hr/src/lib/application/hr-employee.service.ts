import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EmailService, PasswordService } from '@saas/auth';
import { ADDON_SLUGS } from '@saas/constants';
import { PrismaService } from '@saas/database';
import { PaginatedResult } from '@saas/domain-property';
import { AddonCatalogService } from '@saas/marketplace';
import { InAppNotificationService } from '@saas/notifications';
import { RoleService } from '@saas/permissions';
import { CreateHrEmployeeInput, UpdateHrEmployeeInput } from '@saas/validation';
import { randomInt } from 'crypto';
import { HrDepartmentService } from './hr-department.service';
import { HrEmployeeAuditService } from './hr-employee-audit.service';
import { HrEmployeeDocumentService } from './hr-employee-document.service';

@Injectable()
export class HrEmployeeService {
  private readonly logger = new Logger(HrEmployeeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly email: EmailService,
    private readonly roles: RoleService,
    private readonly departments: HrDepartmentService,
    private readonly documents: HrEmployeeDocumentService,
    private readonly addons: AddonCatalogService,
    private readonly audit: HrEmployeeAuditService,
    private readonly notifications: InAppNotificationService,
  ) {}

  async list(
    tenantId: string,
    query: {
      page: number;
      limit: number;
      search?: string;
      status?: string;
      departmentId?: string;
    },
  ): Promise<PaginatedResult<ReturnType<typeof this.toDto>>> {
    const where = {
      tenantId,
      deletedAt: null,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.search
        ? {
            OR: [
              {
                firstName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                lastName: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                email: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                employeeNumber: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                jobTitle: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      this.prisma.hrEmployee.count({ where }),
      this.prisma.hrEmployee.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: [{ updatedAt: 'desc' }],
        include: {
          department: { select: { name: true } },
        },
      }),
    ]);

    const ownerUserId = await this.getOwnerUserId(tenantId);

    return {
      data: rows.map((row) =>
        this.toDto(row, row.department?.name ?? null, ownerUserId),
      ),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit) || 1,
      },
    };
  }

  async getById(tenantId: string, id: string) {
    const employee = await this.requireEmployee(tenantId, id);
    const department = employee.departmentId
      ? await this.prisma.hrDepartment.findFirst({
          where: {
            id: employee.departmentId,
            tenantId,
            deletedAt: null,
          },
          select: { name: true },
        })
      : null;

    return this.toDto(
      employee,
      department?.name ?? null,
      await this.getOwnerUserId(tenantId),
    );
  }

  async getProfile(tenantId: string, id: string, viewerUserId?: string | null) {
    const employee = await this.getById(tenantId, id);
    const activeAddonSlugs = await this.addons.getActiveAddonSlugs(tenantId);
    const entitlements = {
      leave: activeAddonSlugs.includes(ADDON_SLUGS.LEAVE),
      payroll: activeAddonSlugs.includes(ADDON_SLUGS.PAYROLL),
      media: activeAddonSlugs.includes(ADDON_SLUGS.MEDIA),
    };

    const documents = await this.documents.listForEmployee(tenantId, id);

    const lastPayslip = entitlements.payroll
      ? await this.prisma.hrPayslip.findFirst({
          where: { tenantId, employeeId: id, status: 'paid' },
          orderBy: { payDate: 'desc' },
          select: { payDate: true },
        })
      : null;

    return {
      ...employee,
      isSelfView: Boolean(
        employee.userId && viewerUserId && employee.userId === viewerUserId,
      ),
      documents,
      entitlements,
      leaveSummary: entitlements.leave
        ? {
            status: employee.status === 'on_leave' ? 'on_leave' : 'available',
            balanceDays: null,
            pendingRequests: 0,
          }
        : null,
      payrollSummary: entitlements.payroll
        ? {
            lastPayDate:
              lastPayslip?.payDate.toISOString().slice(0, 10) ?? null,
            payFrequency: employee.payFrequency,
            currency: employee.salaryCurrency,
            baseSalary: employee.baseSalary,
          }
        : null,
    };
  }

  async getMyProfile(tenantId: string, userId: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { tenantId, userId, deletedAt: null },
      select: { id: true },
    });

    if (!employee) {
      return null;
    }

    return this.getProfile(tenantId, employee.id, userId);
  }

  async create(
    tenantId: string,
    input: CreateHrEmployeeInput,
    actorUserId?: string | null,
  ) {
    if (input.departmentId) {
      await this.departments.getById(tenantId, input.departmentId);
    }

    const email = input.email?.trim() || null;
    if (email) {
      await this.assertUniqueEmail(tenantId, email);
    }

    const result = await this.prisma.$transaction(
      async (
        tx,
      ): Promise<{
        created: Awaited<ReturnType<typeof tx.hrEmployee.create>>;
        departmentName: string | null;
        tenant: { slug: string; name: string } | null;
        generatedPassword: string | null;
        linkedUserId: string | null;
        linkedUserEmail: string | null;
        linkedMembershipId: string | null;
      }> => {
        let created = await tx.hrEmployee.create({
          data: {
            tenantId,
            departmentId: input.departmentId ?? null,
            employeeNumber: input.employeeNumber?.trim() || null,
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            email,
            phone: input.phone?.trim() || null,
            jobTitle: input.jobTitle?.trim() || null,
            status: input.status ?? 'active',
            hireDate: input.hireDate ? new Date(input.hireDate) : null,
            notes: input.notes?.trim() || null,
            ...this.profileFieldsForCreate(input),
          },
        });

        let generatedPassword: string | null = null;
        let linkedUserId: string | null = null;
        let linkedUserEmail: string | null = null;
        let linkedMembershipId: string | null = null;

        if (email && input.sendInviteEmail !== false) {
          const existingUser = await tx.user.findFirst({
            where: { email: email.toLowerCase(), deletedAt: null },
            select: { id: true, email: true },
          });

          if (existingUser) {
            linkedUserId = existingUser.id;
            linkedUserEmail = existingUser.email;
          } else {
            generatedPassword = this.generateTemporaryPassword();
            const passwordHash = await this.passwords.hash(generatedPassword);
            const createdUser = await tx.user.create({
              data: {
                email: email.toLowerCase(),
                passwordHash,
                firstName: input.firstName.trim(),
                lastName: input.lastName.trim(),
                emailVerified: true,
                emailVerifiedAt: new Date(),
              },
            });
            linkedUserId = createdUser.id;
            linkedUserEmail = createdUser.email;
          }

          if (linkedUserId) {
            const existingMembership = await tx.tenantMembership.findFirst({
              where: {
                tenantId,
                userId: linkedUserId,
                deletedAt: null,
                status: 'active',
              },
              select: { id: true },
            });

            const membership = existingMembership
              ? existingMembership
              : await tx.tenantMembership.create({
                  data: {
                    tenantId,
                    userId: linkedUserId,
                    isOwner: false,
                    status: 'active',
                  },
                  select: { id: true },
                });

            linkedMembershipId = membership.id;

            created = await tx.hrEmployee.update({
              where: { id: created.id },
              data: { userId: linkedUserId },
            });
          }
        }

        const department = created.departmentId
          ? await tx.hrDepartment.findFirst({
              where: { id: created.departmentId, tenantId, deletedAt: null },
              select: { name: true },
            })
          : null;

        const tenant = await tx.tenant.findFirst({
          where: { id: tenantId, deletedAt: null },
          select: { slug: true, name: true },
        });

        return {
          created,
          departmentName: department?.name ?? null,
          tenant,
          generatedPassword,
          linkedUserId,
          linkedUserEmail,
          linkedMembershipId,
        };
      },
    );

    if (result.linkedMembershipId) {
      await this.roles.syncMembershipAccess(
        result.linkedMembershipId,
        tenantId,
        false,
        { grantActiveAddons: true },
      );
    }

    await this.audit.logCreated(
      tenantId,
      result.created.id,
      actorUserId ?? null,
      result.created,
    );

    if (email && input.sendInviteEmail !== false && result.linkedUserEmail) {
      const appUrl = process.env['APP_URL'] ?? 'http://localhost:4300';
      const tenantSlug = result.tenant?.slug ?? '';
      const loginUrl = tenantSlug
        ? `${appUrl}/login?tenant=${encodeURIComponent(tenantSlug)}`
        : `${appUrl}/login`;
      const forgotPasswordUrl = `${appUrl}/forgot-password`;
      const employeeName =
        `${input.firstName.trim()} ${input.lastName.trim()}`.trim();

      try {
        await this.email.sendEmployeeWelcomeEmail(result.linkedUserEmail, {
          tenantName: result.tenant?.name ?? 'Workspace',
          employeeName,
          employeeNumber: result.created.employeeNumber ?? null,
          departmentName: result.departmentName,
          jobTitle: result.created.jobTitle ?? null,
          loginUrl,
          loginEmail: result.linkedUserEmail,
          temporaryPassword: result.generatedPassword,
          forgotPasswordUrl,
        });
      } catch (error) {
        this.logger.error(
          `Failed to send employee login email to ${result.linkedUserEmail}`,
          error instanceof Error ? error.stack : undefined,
        );
      }

      if (result.linkedUserId) {
        await this.notifications.notify({
          tenantId,
          userId: result.linkedUserId,
          membershipId: result.linkedMembershipId,
          category: 'hr',
          type: 'hr.employee_invite',
          title: 'Your workspace account is ready',
          body: `Sign in to ${result.tenant?.name ?? 'your workspace'} with the credentials sent to your email.`,
          href: '/dashboard',
          addonSlug: ADDON_SLUGS.HR,
        });
      }
    }

    return this.toDto(
      result.created,
      result.departmentName,
      await this.getOwnerUserId(tenantId),
    );
  }

  private generateTemporaryPassword(): string {
    const alphabet =
      'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
    let result = '';
    for (let i = 0; i < 14; i += 1) {
      result += alphabet[randomInt(alphabet.length)];
    }
    return result;
  }

  async update(
    tenantId: string,
    id: string,
    input: UpdateHrEmployeeInput,
    actorUserId?: string | null,
  ) {
    const before = await this.requireEmployee(tenantId, id);

    if (input.departmentId) {
      await this.departments.getById(tenantId, input.departmentId);
    }

    const updated = await this.prisma.hrEmployee.update({
      where: { id },
      data: {
        departmentId:
          input.departmentId === undefined
            ? undefined
            : (input.departmentId ?? null),
        firstName: input.firstName?.trim(),
        lastName: input.lastName?.trim(),
        phone:
          input.phone === undefined ? undefined : input.phone?.trim() || null,
        jobTitle:
          input.jobTitle === undefined
            ? undefined
            : input.jobTitle?.trim() || null,
        status: input.status,
        hireDate:
          input.hireDate === undefined
            ? undefined
            : input.hireDate
              ? new Date(input.hireDate)
              : null,
        notes:
          input.notes === undefined ? undefined : input.notes?.trim() || null,
        ...this.profileFieldsForUpdate(input),
      },
    });

    const department = updated.departmentId
      ? await this.prisma.hrDepartment.findFirst({
          where: { id: updated.departmentId, tenantId, deletedAt: null },
          select: { name: true },
        })
      : null;

    await this.audit.logUpdated(
      tenantId,
      id,
      actorUserId ?? null,
      before,
      updated,
    );

    return this.toDto(
      updated,
      department?.name ?? null,
      await this.getOwnerUserId(tenantId),
    );
  }

  private async assertUniqueEmail(
    tenantId: string,
    email: string,
    excludeId?: string,
  ) {
    const duplicate = await this.prisma.hrEmployee.findFirst({
      where: {
        tenantId,
        deletedAt: null,
        email: { equals: email, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException('An employee with this email already exists');
    }
  }

  private async requireEmployee(tenantId: string, id: string) {
    const employee = await this.prisma.hrEmployee.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!employee) {
      throw new NotFoundException('Employee not found');
    }
    return employee;
  }

  private async getOwnerUserId(tenantId: string) {
    const owner = await this.prisma.tenantMembership.findFirst({
      where: { tenantId, isOwner: true, deletedAt: null, status: 'active' },
      select: { userId: true },
    });
    return owner?.userId ?? null;
  }

  private profileFieldsForCreate(input: CreateHrEmployeeInput) {
    return {
      gender: input.gender,
      nationality: input.nationality?.trim() || null,
      employmentType: input.employmentType ?? null,
      educationLevel: input.educationLevel?.trim() || null,
      degree: input.degree?.trim() || null,
      addressLine1: input.addressLine1?.trim() || null,
      addressLine2: input.addressLine2?.trim() || null,
      city: input.city?.trim() || null,
      postalCode: input.postalCode?.trim() || null,
      taxNumber: input.taxNumber?.trim() || null,
      taxOffice: input.taxOffice?.trim() || null,
      taxStatus: input.taxStatus ?? null,
      baseSalary: input.baseSalary ?? null,
      housingAllowance: input.housingAllowance ?? null,
      transportAllowance: input.transportAllowance ?? null,
      annualRentPaid: input.annualRentPaid ?? null,
      nhfEnabled: input.nhfEnabled ?? true,
      nhisEnabled: input.nhisEnabled ?? false,
      payFrequency: input.payFrequency ?? null,
      salaryCurrency: input.salaryCurrency?.trim() || 'NGN',
      accountName: input.accountName?.trim() || null,
      bankName: input.bankName?.trim() || null,
      accountNumber: input.accountNumber?.trim() || null,
      sortCode: input.sortCode?.trim() || null,
    };
  }

  private profileFieldsForUpdate(input: UpdateHrEmployeeInput) {
    return {
      gender: input.gender === undefined ? undefined : input.gender,
      nationality:
        input.nationality === undefined
          ? undefined
          : input.nationality?.trim() || null,
      employmentType:
        input.employmentType === undefined
          ? undefined
          : (input.employmentType ?? null),
      educationLevel:
        input.educationLevel === undefined
          ? undefined
          : input.educationLevel?.trim() || null,
      degree:
        input.degree === undefined ? undefined : input.degree?.trim() || null,
      addressLine1:
        input.addressLine1 === undefined
          ? undefined
          : input.addressLine1?.trim() || null,
      addressLine2:
        input.addressLine2 === undefined
          ? undefined
          : input.addressLine2?.trim() || null,
      city: input.city === undefined ? undefined : input.city?.trim() || null,
      postalCode:
        input.postalCode === undefined
          ? undefined
          : input.postalCode?.trim() || null,
      taxNumber:
        input.taxNumber === undefined
          ? undefined
          : input.taxNumber?.trim() || null,
      taxOffice:
        input.taxOffice === undefined
          ? undefined
          : input.taxOffice?.trim() || null,
      taxStatus:
        input.taxStatus === undefined ? undefined : (input.taxStatus ?? null),
      baseSalary:
        input.baseSalary === undefined ? undefined : (input.baseSalary ?? null),
      housingAllowance:
        input.housingAllowance === undefined
          ? undefined
          : (input.housingAllowance ?? null),
      transportAllowance:
        input.transportAllowance === undefined
          ? undefined
          : (input.transportAllowance ?? null),
      annualRentPaid:
        input.annualRentPaid === undefined
          ? undefined
          : (input.annualRentPaid ?? null),
      nhfEnabled: input.nhfEnabled === undefined ? undefined : input.nhfEnabled,
      nhisEnabled:
        input.nhisEnabled === undefined ? undefined : input.nhisEnabled,
      payFrequency:
        input.payFrequency === undefined
          ? undefined
          : (input.payFrequency ?? null),
      salaryCurrency:
        input.salaryCurrency === undefined
          ? undefined
          : input.salaryCurrency?.trim() || 'NGN',
      accountName:
        input.accountName === undefined
          ? undefined
          : input.accountName?.trim() || null,
      bankName:
        input.bankName === undefined
          ? undefined
          : input.bankName?.trim() || null,
      accountNumber:
        input.accountNumber === undefined
          ? undefined
          : input.accountNumber?.trim() || null,
      sortCode:
        input.sortCode === undefined
          ? undefined
          : input.sortCode?.trim() || null,
    };
  }

  private toDto(
    row: {
      id: string;
      userId: string | null;
      departmentId: string | null;
      employeeNumber: string | null;
      firstName: string;
      lastName: string;
      email: string | null;
      phone: string | null;
      jobTitle: string | null;
      status: string;
      hireDate: Date | null;
      notes: string | null;
      gender: string | null;
      nationality: string | null;
      employmentType: string | null;
      educationLevel: string | null;
      degree: string | null;
      addressLine1: string | null;
      addressLine2: string | null;
      city: string | null;
      postalCode: string | null;
      taxNumber: string | null;
      taxOffice: string | null;
      taxStatus: string | null;
      baseSalary: { toNumber(): number } | null;
      housingAllowance: { toNumber(): number } | null;
      transportAllowance: { toNumber(): number } | null;
      annualRentPaid: { toNumber(): number } | null;
      nhfEnabled: boolean;
      nhisEnabled: boolean;
      payFrequency: string | null;
      salaryCurrency: string | null;
      accountName: string | null;
      bankName: string | null;
      accountNumber: string | null;
      sortCode: string | null;
      createdAt: Date;
      updatedAt: Date;
    },
    departmentName: string | null,
    ownerUserId: string | null,
  ) {
    return {
      id: row.id,
      userId: row.userId,
      isWorkspaceOwner: Boolean(row.userId && row.userId === ownerUserId),
      departmentId: row.departmentId,
      departmentName,
      employeeNumber: row.employeeNumber,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      jobTitle: row.jobTitle,
      status: row.status,
      hireDate: row.hireDate ? row.hireDate.toISOString().slice(0, 10) : null,
      notes: row.notes,
      gender: row.gender,
      nationality: row.nationality,
      employmentType: row.employmentType,
      educationLevel: row.educationLevel,
      degree: row.degree,
      addressLine1: row.addressLine1,
      addressLine2: row.addressLine2,
      city: row.city,
      postalCode: row.postalCode,
      taxNumber: row.taxNumber,
      taxOffice: row.taxOffice,
      taxStatus: row.taxStatus,
      baseSalary: row.baseSalary ? Number(row.baseSalary) : null,
      housingAllowance: row.housingAllowance
        ? Number(row.housingAllowance)
        : null,
      transportAllowance: row.transportAllowance
        ? Number(row.transportAllowance)
        : null,
      annualRentPaid: row.annualRentPaid ? Number(row.annualRentPaid) : null,
      nhfEnabled: row.nhfEnabled,
      nhisEnabled: row.nhisEnabled,
      payFrequency: row.payFrequency,
      salaryCurrency: row.salaryCurrency,
      accountName: row.accountName,
      bankName: row.bankName,
      accountNumber: row.accountNumber,
      sortCode: row.sortCode,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
