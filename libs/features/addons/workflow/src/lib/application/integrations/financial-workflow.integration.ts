import { Injectable } from '@nestjs/common';
import { Prisma } from '@saas/database';

export interface FinancialWorkflowResult {
  financialLinkId: string;
  journalEntryId: string | null;
  externalReference: string | null;
}

@Injectable()
export class FinancialWorkflowIntegration {
  async onFinallyApproved(
    tx: Prisma.TransactionClient,
    request: {
      id: string;
      referenceNumber: string;
      amount: { toString(): string } | null;
      currency: string;
      requiresFinancialProcessing: boolean;
    },
  ): Promise<FinancialWorkflowResult | null> {
    if (!request.requiresFinancialProcessing) {
      return null;
    }

    const link = await tx.workflowFinancialLink.create({
      data: {
        requestId: request.id,
        externalReference: request.referenceNumber,
        metadata: {
          amount: request.amount?.toString() ?? null,
          currency: request.currency,
          status: 'pending_accounting',
          note: 'Journal entry posting can be wired to accounting services',
        },
      },
    });

    return {
      financialLinkId: link.id,
      journalEntryId: link.journalEntryId,
      externalReference: link.externalReference,
    };
  }
}
