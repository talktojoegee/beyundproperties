import { Injectable, Logger } from '@nestjs/common';
import { PrismaService, Prisma } from '@saas/database';
import type { AiToolContext } from '../domain/ai.types';

const CRM_CREATE = 'crm:create';
const LEAVE_READ = 'leave:read';
const WORKFLOW_READ = 'workflow:read';
const WORKFLOW_APPROVE = 'workflow:approve';
const WORKFLOW_CREATE = 'workflow:create';
const PROJECTS_READ = 'projects:read';
const PROJECTS_MANAGE = 'projects:manage';

function has(context: AiToolContext, slug: string) {
  return context.permissions.includes(slug);
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function num(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function dateFromStr(value: unknown): Date | undefined {
  const s = str(value);
  if (!s) return undefined;
  if (/^today$/i.test(s)) return new Date(today());
  if (/^\d+\s*days?\s*(from\s*(now|today))?$/i.test(s)) {
    const days = parseInt(s, 10);
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? undefined : d;
}

function dateStr(value: unknown): string | undefined {
  const d = dateFromStr(value);
  return d ? d.toISOString().slice(0, 10) : undefined;
}

@Injectable()
export class AiWriteToolsService {
  private readonly logger = new Logger(AiWriteToolsService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── CRM: Create Contact ──────────────────────────────────────────────

  async createContact(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, CRM_CREATE)) {
      return { error: 'You do not have CRM create permission.' };
    }

    const firstName = str(input['firstName']);
    const lastName = str(input['lastName']);
    if (!firstName || !lastName) {
      return { error: 'First name and last name are required.' };
    }

    const contact = await this.prisma.crmContact.create({
      data: {
        tenantId: context.tenantId,
        firstName,
        lastName,
        email: str(input['email']) || null,
        phone: str(input['phone']) || null,
        company: str(input['company']) || null,
        type: str(input['type'], 'client') as 'client' | 'lead' | 'vendor' | 'other',
        notes: str(input['notes']) || null,
      },
    });

    return {
      created: true,
      id: contact.id,
      name: `${firstName} ${lastName}`,
      email: contact.email,
      type: contact.type,
    };
  }

  // ── CRM: Add Lead ────────────────────────────────────────────────────

  async addLead(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, CRM_CREATE)) {
      return { error: 'You do not have CRM create permission.' };
    }

    const title = str(input['title']);
    if (!title) {
      return { error: 'Lead title is required.' };
    }

    let contactId = str(input['contactId']) || null;
    const email = str(input['email']);
    const firstName = str(input['firstName']);
    const lastName = str(input['lastName']);

    if (!contactId && (email || (firstName && lastName))) {
      const existing = email
        ? await this.prisma.crmContact.findFirst({
            where: { tenantId: context.tenantId, email, deletedAt: null },
            select: { id: true },
          })
        : null;

      if (existing) {
        contactId = existing.id;
      } else if (firstName && lastName) {
        const contact = await this.prisma.crmContact.create({
          data: {
            tenantId: context.tenantId,
            firstName,
            lastName,
            email: email || null,
            phone: str(input['phone']) || null,
            company: str(input['company']) || null,
            type: 'lead',
          },
        });
        contactId = contact.id;
      }
    }

    let pipelineStageId = str(input['pipelineStageId']) || '';
    if (!pipelineStageId) {
      const defaultStage = await this.prisma.crmPipelineStage.findFirst({
        where: { tenantId: context.tenantId, isDefault: true },
        select: { id: true },
      });
      if (!defaultStage) {
        const firstStage = await this.prisma.crmPipelineStage.findFirst({
          where: { tenantId: context.tenantId },
          orderBy: { sortOrder: 'asc' },
          select: { id: true },
        });
        if (!firstStage) {
          return { error: 'No pipeline stages found. Please set up CRM pipeline stages first.' };
        }
        pipelineStageId = firstStage.id;
      } else {
        pipelineStageId = defaultStage.id;
      }
    }

    const lead = await this.prisma.crmLead.create({
      data: {
        tenantId: context.tenantId,
        title,
        contactId,
        pipelineStageId,
        firstName: firstName || null,
        lastName: lastName || null,
        email: email || null,
        phone: str(input['phone']) || null,
        company: str(input['company']) || null,
        source: (str(input['source']) || 'other') as never,
        value: num(input['value']) != null ? new Prisma.Decimal(num(input['value'])!) : null,
        notes: str(input['notes']) || null,
      },
    });

    return {
      created: true,
      id: lead.id,
      title: lead.title,
      contactId,
    };
  }

  // ── CRM: Create Invoice ──────────────────────────────────────────────

  async createInvoice(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, CRM_CREATE)) {
      return { error: 'You do not have CRM create permission.' };
    }

    const title = str(input['title']) || str(input['product']) || str(input['description']);
    if (!title) {
      return { error: 'Invoice title or product name is required.' };
    }

    let contactId = str(input['contactId']) || null;
    const customerEmail = str(input['customerEmail']) || str(input['email']);
    if (!contactId && customerEmail) {
      const contact = await this.prisma.crmContact.findFirst({
        where: { tenantId: context.tenantId, email: customerEmail, deletedAt: null },
        select: { id: true },
      });
      contactId = contact?.id ?? null;
    }

    let locationId = str(input['locationId']) || null;
    const locationName = str(input['location']);
    if (!locationId && locationName) {
      const location = await this.prisma.crmLocation.findFirst({
        where: {
          tenantId: context.tenantId,
          name: { contains: locationName, mode: 'insensitive' },
        },
        select: { id: true },
      });
      locationId = location?.id ?? null;
    }

    // Look up product by name to get its price
    let productId: string | null = str(input['productId']) || null;
    let productPrice = 0;
    const productName = str(input['product']) || str(input['title']);
    if (!productId && productName) {
      const product = await this.prisma.crmProduct.findFirst({
        where: {
          tenantId: context.tenantId,
          deletedAt: null,
          isActive: true,
          OR: [
            { name: { contains: productName, mode: 'insensitive' } },
            { sku: { contains: productName, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, price: true },
      });
      if (product) {
        productId = product.id;
        productPrice = Number(product.price);
      }
    }

    const quantity = num(input['quantity']) ?? 1;
    const unitPrice = num(input['unitPrice']) ?? num(input['amount']) ?? productPrice;
    const discountAmount = num(input['discountAmount']) ?? 0;
    const taxAmount = num(input['taxAmount']) ?? 0;
    const totalAmount = quantity * unitPrice - discountAmount + taxAmount;

    const invoiceDate = dateStr(input['invoiceDate']) ?? today();
    const dueDate = dateStr(input['dueDate']) ?? undefined;

    const nextNumber = await this.getNextInvoiceNumber(context.tenantId);

    const invoice = await this.prisma.crmInvoice.create({
      data: {
        tenantId: context.tenantId,
        contactId,
        locationId,
        invoiceNumber: nextNumber,
        title,
        invoiceDate: new Date(invoiceDate),
        dueDate: dueDate ? new Date(dueDate) : null,
        amount: new Prisma.Decimal(totalAmount),
        totalAmount: new Prisma.Decimal(totalAmount),
        discountAmount: new Prisma.Decimal(discountAmount),
        taxAmount: new Prisma.Decimal(taxAmount),
        notes: str(input['notes']) || null,
        status: 'draft',
        lineItems: {
          create: [
            {
              productId: productId ?? undefined,
              description: title,
              quantity: new Prisma.Decimal(quantity),
              unitPrice: new Prisma.Decimal(unitPrice),
              lineTotal: new Prisma.Decimal(quantity * unitPrice),
              discountAmount: new Prisma.Decimal(discountAmount),
              taxAmount: new Prisma.Decimal(taxAmount),
            },
          ],
        },
      },
    });

    return {
      created: true,
      id: invoice.id,
      invoiceNumber: nextNumber,
      title,
      totalAmount: totalAmount.toString(),
      status: 'draft',
      customerEmail: customerEmail || null,
      invoiceDate,
      dueDate: dueDate ?? null,
    };
  }

  // ── Projects: Create Project ─────────────────────────────────────────

  async createProject(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, PROJECTS_MANAGE)) {
      return { error: 'You do not have projects manage permission.' };
    }

    const name = str(input['name']);
    if (!name) {
      return { error: 'Project name is required.' };
    }

    const membership = await this.prisma.tenantMembership.findFirst({
      where: { tenantId: context.tenantId, userId: context.userId },
      select: { id: true },
    });

    const project = await this.prisma.project.create({
      data: {
        tenantId: context.tenantId,
        name,
        description: str(input['description']) || null,
        status: (str(input['status'], 'planning') as 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled'),
        priority: (str(input['priority'], 'medium') as 'low' | 'medium' | 'high' | 'urgent'),
        startDate: dateFromStr(input['startDate']) ?? null,
        dueDate: dateFromStr(input['dueDate']) ?? null,
        budget: num(input['budget']) != null ? new Prisma.Decimal(num(input['budget'])!) : null,
        currency: str(input['currency'], 'NGN'),
        createdByMembershipId: membership?.id ?? null,
      },
    });

    return {
      created: true,
      id: project.id,
      name: project.name,
      status: project.status,
      priority: project.priority,
    };
  }

  // ── Projects: Analyse Performance ────────────────────────────────────

  async analyseProjectPerformance(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, PROJECTS_READ)) {
      return { error: 'You do not have projects permission.' };
    }

    const projectId = str(input['projectId']);
    const projectName = str(input['projectName']);

    let project;
    if (projectId) {
      project = await this.prisma.project.findFirst({
        where: { id: projectId, tenantId: context.tenantId },
      });
    } else if (projectName) {
      project = await this.prisma.project.findFirst({
        where: {
          tenantId: context.tenantId,
          name: { contains: projectName, mode: 'insensitive' },
        },
      });
    }

    if (!project) {
      const projects = await this.prisma.project.findMany({
        where: { tenantId: context.tenantId },
        select: {
          id: true,
          name: true,
          status: true,
          priority: true,
          progressPercent: true,
          budget: true,
          actualCost: true,
          startDate: true,
          dueDate: true,
          _count: { select: { tasks: true, members: true } },
        },
        orderBy: { updatedAt: 'desc' },
        take: 10,
      });

      const totalTasks = await this.prisma.projectTask.count({
        where: { tenantId: context.tenantId },
      });
      const completedTasks = await this.prisma.projectTask.count({
        where: { tenantId: context.tenantId, status: 'done' },
      });
      const overdueTasks = await this.prisma.projectTask.count({
        where: {
          tenantId: context.tenantId,
          status: { notIn: ['done', 'cancelled'] },
          dueDate: { lt: new Date() },
        },
      });

      return {
        found: true,
        scope: 'all_projects',
        projectCount: projects.length,
        totalTasks,
        completedTasks,
        overdueTasks,
        completionRate: totalTasks > 0 ? `${Math.round((completedTasks / totalTasks) * 100)}%` : 'N/A',
        items: projects.map((p) => ({
          name: p.name,
          status: p.status,
          priority: p.priority,
          progress: `${p.progressPercent}%`,
          tasks: p._count.tasks,
          members: p._count.members,
          budget: p.budget?.toString() ?? null,
          actualCost: p.actualCost?.toString() ?? null,
          startDate: p.startDate?.toISOString().slice(0, 10) ?? null,
          dueDate: p.dueDate?.toISOString().slice(0, 10) ?? null,
        })),
      };
    }

    const [totalTasks, completedTasks, overdueTasks, inProgressTasks, members, milestones] =
      await Promise.all([
        this.prisma.projectTask.count({ where: { projectId: project.id } }),
        this.prisma.projectTask.count({ where: { projectId: project.id, status: 'done' } }),
        this.prisma.projectTask.count({
          where: {
            projectId: project.id,
            status: { notIn: ['done', 'cancelled'] },
            dueDate: { lt: new Date() },
          },
        }),
        this.prisma.projectTask.count({
          where: { projectId: project.id, status: 'in_progress' },
        }),
        this.prisma.projectMember.count({ where: { projectId: project.id } }),
        this.prisma.projectMilestone.findMany({
          where: { projectId: project.id },
          select: { name: true, status: true, dueDate: true },
          orderBy: { dueDate: 'asc' },
        }),
      ]);

    const isOverdue =
      project.dueDate && project.status !== 'completed' && project.dueDate < new Date();
    const budgetUsed =
      project.budget && project.actualCost
        ? `${Math.round((Number(project.actualCost) / Number(project.budget)) * 100)}%`
        : null;

    return {
      found: true,
      scope: 'single_project',
      name: project.name,
      status: project.status,
      priority: project.priority,
      progress: `${project.progressPercent}%`,
      isOverdue,
      startDate: project.startDate?.toISOString().slice(0, 10) ?? null,
      dueDate: project.dueDate?.toISOString().slice(0, 10) ?? null,
      budget: project.budget?.toString() ?? null,
      actualCost: project.actualCost?.toString() ?? null,
      budgetUsed,
      totalTasks,
      completedTasks,
      inProgressTasks,
      overdueTasks,
      completionRate: totalTasks > 0 ? `${Math.round((completedTasks / totalTasks) * 100)}%` : 'N/A',
      teamSize: members,
      milestones: milestones.map((m) => ({
        name: m.name,
        status: m.status,
        dueDate: m.dueDate?.toISOString().slice(0, 10) ?? null,
      })),
    };
  }

  // ── Leave: Submit Application ────────────────────────────────────────

  async submitLeaveApplication(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, LEAVE_READ)) {
      return { error: 'You do not have leave permission.' };
    }

    const leaveType = str(input['leaveType'], 'annual');
    const startDate = dateStr(input['startDate']);
    const endDate = dateStr(input['endDate']);
    const reason = str(input['reason']) || null;

    if (!startDate || !endDate) {
      return { error: 'Start date and end date are required (YYYY-MM-DD).' };
    }

    if (!context.employeeId) {
      return { error: 'An employee profile is required to submit leave.' };
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      return { error: 'End date cannot be before start date.' };
    }

    const diffDays = Math.ceil((end.getTime() - start.getTime()) / (86400000)) + 1;

    const application = await this.prisma.hrLeaveApplication.create({
      data: {
        tenantId: context.tenantId,
        employeeId: context.employeeId,
        leaveType,
        startDate: start,
        endDate: end,
        days: new Prisma.Decimal(diffDays),
        status: 'pending',
        reason,
      },
    });

    return {
      created: true,
      id: application.id,
      leaveType,
      startDate,
      endDate,
      days: diffDays,
      status: 'pending',
    };
  }

  // ── Workflow: Create Request ──────────────────────────────────────────

  async createWorkflowRequest(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, WORKFLOW_CREATE)) {
      return { error: 'You do not have workflow create permission.' };
    }

    const title = str(input['title']);
    if (!title) {
      return { error: 'Request title is required.' };
    }

    let workflowTypeId = str(input['workflowTypeId']);
    const typeName = str(input['typeName']) || str(input['workflowType']);

    if (!workflowTypeId && typeName) {
      const type = await this.prisma.workflowType.findFirst({
        where: {
          tenantId: context.tenantId,
          isActive: true,
          OR: [
            { name: { contains: typeName, mode: 'insensitive' } },
            { code: { contains: typeName, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, referencePrefix: true },
      });
      if (type) {
        workflowTypeId = type.id;
      }
    }

    if (!workflowTypeId) {
      const types = await this.prisma.workflowType.findMany({
        where: { tenantId: context.tenantId, isActive: true },
        select: { id: true, name: true, code: true },
        take: 10,
      });
      return {
        error: 'Please specify the workflow type.',
        availableTypes: types.map((t) => ({ name: t.name, code: t.code })),
      };
    }

    const workflowType = await this.prisma.workflowType.findFirst({
      where: { id: workflowTypeId, tenantId: context.tenantId, isActive: true },
      select: { id: true, referencePrefix: true },
    });

    if (!workflowType) {
      return { error: 'Workflow type not found or inactive.' };
    }

    const membership = await this.prisma.tenantMembership.findFirst({
      where: { tenantId: context.tenantId, userId: context.userId },
      select: { id: true },
    });

    if (!membership) {
      return { error: 'Membership not found.' };
    }

    const count = await this.prisma.workflowRequest.count({
      where: { tenantId: context.tenantId, workflowTypeId },
    });

    const referenceNumber = `${workflowType.referencePrefix}-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;

    const request = await this.prisma.workflowRequest.create({
      data: {
        tenantId: context.tenantId,
        workflowTypeId,
        requesterMembershipId: membership.id,
        requesterEmployeeId: context.employeeId,
        title,
        description: str(input['description']) || null,
        referenceNumber,
        status: 'draft',
        amount: num(input['amount']) != null ? new Prisma.Decimal(num(input['amount'])!) : null,
        currency: str(input['currency'], 'NGN'),
        departmentId: str(input['departmentId']) || context.departmentId || null,
        payload: input['payload'] && typeof input['payload'] === 'object'
          ? input['payload'] as Prisma.InputJsonValue
          : {},
      },
    });

    return {
      created: true,
      id: request.id,
      referenceNumber,
      title,
      status: 'draft',
      message: 'Workflow request created as a draft. Submit it through the Workflow module or ask me to submit it.',
    };
  }

  // ── Workflow: Approve Requests ────────────────────────────────────────

  async approveWorkflowRequests(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, WORKFLOW_APPROVE)) {
      return { error: 'You do not have workflow approval permission.' };
    }

    const scope = str(input['scope'], 'all');
    const requestIds = Array.isArray(input['requestIds']) ? (input['requestIds'] as string[]) : [];
    const comment = str(input['comment']) || null;

    const employee = context.employeeId
      ? await this.prisma.hrEmployee.findFirst({
          where: { id: context.employeeId, tenantId: context.tenantId, deletedAt: null },
          select: { id: true },
        })
      : null;

    if (!employee) {
      return { error: 'An employee profile is required to approve workflow requests.' };
    }

    const where: Record<string, unknown> = {
      tenantId: context.tenantId,
      status: 'pending_approval',
      currentAssigneeEmployeeId: employee.id,
    };

    if (scope === 'selected' && requestIds.length > 0) {
      where.id = { in: requestIds };
    }

    const requests = await this.prisma.workflowRequest.findMany({
      where: where as never,
      include: {
        workflowType: { select: { name: true, rules: true } },
        currentStep: true,
      },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });

    if (requests.length === 0) {
      return {
        found: true,
        approved: 0,
        message: 'You have no pending workflow requests assigned to you.',
        items: [],
      };
    }

    const results: Array<Record<string, unknown>> = [];
    let approvedCount = 0;
    let failedCount = 0;

    for (const request of requests) {
      try {
        if (!request.currentStepId || !request.currentStep) {
          results.push({ referenceNumber: request.referenceNumber, title: request.title, status: 'skipped', reason: 'No active step' });
          failedCount += 1;
          continue;
        }

        const rules = parseRules(request.workflowType.rules);
        if (rules.requiresSegregation && request.requesterEmployeeId === employee.id) {
          results.push({ referenceNumber: request.referenceNumber, title: request.title, status: 'skipped', reason: 'Cannot approve your own request' });
          failedCount += 1;
          continue;
        }

        await this.prisma.$transaction(async (tx) => {
          await tx.workflowStep.update({ where: { id: request.currentStepId! }, data: { status: 'completed', completedAt: new Date() } });
          await tx.workflowRequest.update({
            where: { id: request.id },
            data: { status: 'finally_approved', finallyApprovedAt: new Date(), currentStepId: null, currentAssigneeEmployeeId: null, lockVersion: { increment: 1 } },
          });
          const membership = await tx.tenantMembership.findFirst({ where: { tenantId: context.tenantId, userId: context.userId }, select: { id: true } });
          if (membership) {
            await tx.workflowAction.create({
              data: { tenantId: context.tenantId, requestId: request.id, stepId: request.currentStepId!, actionType: 'final_approve', actorMembershipId: membership.id, actorEmployeeId: employee.id, previousStatus: 'pending_approval', newStatus: 'finally_approved', comment },
            });
          }
        });

        results.push({ referenceNumber: request.referenceNumber, title: request.title, status: 'approved', amount: request.amount?.toString() ?? null });
        approvedCount += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(`AI approval failed for ${request.referenceNumber}: ${message}`);
        results.push({ referenceNumber: request.referenceNumber, title: request.title, status: 'failed', reason: message });
        failedCount += 1;
      }
    }

    return { found: true, approved: approvedCount, failed: failedCount, total: requests.length, items: results };
  }

  // ── Workflow: Reject Request ──────────────────────────────────────────

  async rejectWorkflowRequest(context: AiToolContext, input: Record<string, unknown>) {
    if (!has(context, WORKFLOW_APPROVE)) {
      return { error: 'You do not have workflow approval permission.' };
    }

    const requestId = str(input['requestId']);
    const referenceNumber = str(input['referenceNumber']);
    const reason = str(input['reason']);

    if (!reason) return { error: 'A rejection reason is required.' };

    const employee = context.employeeId
      ? await this.prisma.hrEmployee.findFirst({ where: { id: context.employeeId, tenantId: context.tenantId, deletedAt: null }, select: { id: true } })
      : null;

    if (!employee) return { error: 'An employee profile is required.' };

    const request = await this.prisma.workflowRequest.findFirst({
      where: {
        tenantId: context.tenantId,
        status: 'pending_approval',
        currentAssigneeEmployeeId: employee.id,
        ...(requestId ? { id: requestId } : {}),
        ...(referenceNumber ? { referenceNumber } : {}),
      },
      include: { currentStep: true },
    });

    if (!request) return { found: false, error: 'No matching pending request assigned to you.' };
    if (!request.currentStepId) return { found: true, error: 'No active approval step.' };

    await this.prisma.$transaction(async (tx) => {
      await tx.workflowStep.update({ where: { id: request.currentStepId! }, data: { status: 'rejected', completedAt: new Date() } });
      await tx.workflowRequest.update({ where: { id: request.id }, data: { status: 'rejected', currentStepId: null, currentAssigneeEmployeeId: null, lockVersion: { increment: 1 } } });
      const membership = await tx.tenantMembership.findFirst({ where: { tenantId: context.tenantId, userId: context.userId }, select: { id: true } });
      if (membership) {
        await tx.workflowAction.create({
          data: { tenantId: context.tenantId, requestId: request.id, stepId: request.currentStepId!, actionType: 'reject', actorMembershipId: membership.id, actorEmployeeId: employee.id, previousStatus: 'pending_approval', newStatus: 'rejected', reason },
        });
      }
    });

    return { found: true, rejected: true, referenceNumber: request.referenceNumber, title: request.title };
  }

  // ── Helpers ───────────────────────────────────────────────────────────

  private async getNextInvoiceNumber(tenantId: string): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.prisma.crmInvoice.count({
      where: { tenantId, invoiceNumber: { startsWith: `INV-${year}` } },
    });
    return `INV-${year}-${String(count + 1).padStart(5, '0')}`;
  }
}

function parseRules(rules: unknown): { requiresSegregation: boolean } {
  if (rules && typeof rules === 'object' && !Array.isArray(rules)) {
    const obj = rules as Record<string, unknown>;
    return { requiresSegregation: obj['segregationOfDuties'] === true || obj['preventSelfApproval'] === true };
  }
  return { requiresSegregation: false };
}
