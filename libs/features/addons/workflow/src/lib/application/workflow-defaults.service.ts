import { Injectable } from '@nestjs/common';
import {
  DEFAULT_WORKFLOW_RULES,
  DEFAULT_WORKFLOW_TYPE_SEEDS,
} from '@saas/constants';
import { PrismaService } from '@saas/database';

@Injectable()
export class WorkflowDefaultsService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureWorkflowTypes(tenantId: string) {
    await this.prisma.workflowType.updateMany({
      where: { tenantId, code: 'LEAVE_REQUEST' },
      data: { isActive: false },
    });

    const existingCount = await this.prisma.workflowType.count({
      where: { tenantId },
    });

    if (existingCount === 0) {
      await this.prisma.workflowType.createMany({
        data: DEFAULT_WORKFLOW_TYPE_SEEDS.map((seed) => ({
          tenantId,
          code: seed.code,
          name: seed.name,
          description: seed.description,
          category: seed.category,
          referencePrefix: seed.referencePrefix,
          requiresFinancialProcessing: seed.requiresFinancialProcessing,
          requiresAccountingAddon: seed.requiresAccountingAddon,
          rules: DEFAULT_WORKFLOW_RULES,
          isActive: true,
        })),
      });

      return { seeded: DEFAULT_WORKFLOW_TYPE_SEEDS.length };
    }

    await Promise.all(
      DEFAULT_WORKFLOW_TYPE_SEEDS.map((seed) =>
        this.prisma.workflowType.updateMany({
          where: { tenantId, code: seed.code },
          data: {
            name: seed.name,
            description: seed.description,
            category: seed.category,
          },
        }),
      ),
    );

    return { seeded: 0 };
  }
}
