import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@saas/database';
import {
  CreateWorkflowTypeInput,
  UpdateWorkflowTypeInput,
} from '@saas/validation';
import {
  parseWorkflowRules,
  serializeWorkflowRules,
} from '../domain/workflow-rules';
import { WorkflowDefaultsService } from './workflow-defaults.service';

@Injectable()
export class WorkflowTypeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly defaults: WorkflowDefaultsService,
  ) {}

  async listTypes(tenantId: string, includeInactive = false) {
    await this.defaults.ensureWorkflowTypes(tenantId);

    const rows = await this.prisma.workflowType.findMany({
      where: {
        tenantId,
        ...(includeInactive ? {} : { isActive: true }),
      },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });

    return rows.map((row) => this.toDto(row));
  }

  async getType(tenantId: string, id: string) {
    const row = await this.requireType(tenantId, id);
    return this.toDto(row);
  }

  async createType(tenantId: string, input: CreateWorkflowTypeInput) {
    const code = input.code.trim().toUpperCase();
    await this.assertUniqueCode(tenantId, code);

    const created = await this.prisma.workflowType.create({
      data: {
        tenantId,
        code,
        name: input.name.trim(),
        description: input.description ?? null,
        category: input.category ?? null,
        isActive: input.isActive ?? true,
        routingMode: input.routingMode ?? 'dynamic',
        referencePrefix: input.referencePrefix.trim().toUpperCase(),
        requiresFinancialProcessing: input.requiresFinancialProcessing ?? false,
        requiresAccountingAddon: input.requiresAccountingAddon ?? false,
        rules: serializeWorkflowRules(input.rules ?? {}),
      },
    });

    return this.toDto(created);
  }

  async updateType(tenantId: string, id: string, input: UpdateWorkflowTypeInput) {
    const existing = await this.requireType(tenantId, id);
    const code = input.code?.trim().toUpperCase();

    if (code && code !== existing.code) {
      await this.assertUniqueCode(tenantId, code, id);
    }

    const updated = await this.prisma.workflowType.update({
      where: { id },
      data: {
        ...(code !== undefined ? { code } : {}),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description }
          : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.routingMode !== undefined
          ? { routingMode: input.routingMode }
          : {}),
        ...(input.referencePrefix !== undefined
          ? { referencePrefix: input.referencePrefix.trim().toUpperCase() }
          : {}),
        ...(input.requiresFinancialProcessing !== undefined
          ? { requiresFinancialProcessing: input.requiresFinancialProcessing }
          : {}),
        ...(input.requiresAccountingAddon !== undefined
          ? { requiresAccountingAddon: input.requiresAccountingAddon }
          : {}),
        ...(input.rules !== undefined
          ? {
              rules: serializeWorkflowRules({
                ...parseWorkflowRules(existing.rules),
                ...input.rules,
              }),
            }
          : {}),
      },
    });

    return this.toDto(updated);
  }

  private async requireType(tenantId: string, id: string) {
    const row = await this.prisma.workflowType.findFirst({
      where: { id, tenantId },
    });

    if (!row) {
      throw new NotFoundException('Workflow type not found');
    }

    return row;
  }

  private async assertUniqueCode(
    tenantId: string,
    code: string,
    excludeId?: string,
  ) {
    const existing = await this.prisma.workflowType.findFirst({
      where: {
        tenantId,
        code,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException('A workflow type with this code already exists');
    }
  }

  private toDto(row: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    category: string | null;
    isActive: boolean;
    routingMode: string;
    referencePrefix: string;
    requiresFinancialProcessing: boolean;
    requiresAccountingAddon: boolean;
    rules: unknown;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      category: row.category,
      isActive: row.isActive,
      routingMode: row.routingMode,
      referencePrefix: row.referencePrefix,
      requiresFinancialProcessing: row.requiresFinancialProcessing,
      requiresAccountingAddon: row.requiresAccountingAddon,
      rules: parseWorkflowRules(row.rules),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
