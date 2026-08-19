import { Injectable } from '@nestjs/common';
import { Prisma } from '@saas/database';

@Injectable()
export class WorkflowNumberingService {
  async generateReference(
    tx: Prisma.TransactionClient,
    tenantId: string,
    workflowTypeId: string,
    referencePrefix: string,
    now = new Date(),
  ) {
    const year = now.getUTCFullYear();

    const sequence = await tx.workflowSequence.upsert({
      where: {
        tenantId_workflowTypeId_year: {
          tenantId,
          workflowTypeId,
          year,
        },
      },
      create: {
        tenantId,
        workflowTypeId,
        year,
        lastNumber: 1,
      },
      update: {
        lastNumber: { increment: 1 },
      },
    });

    const serial = String(sequence.lastNumber).padStart(6, '0');
    return `${referencePrefix}-${year}-${serial}`;
  }
}
