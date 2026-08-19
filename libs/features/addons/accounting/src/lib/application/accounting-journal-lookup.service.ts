import { Injectable } from '@nestjs/common';
import { PrismaService } from '@saas/database';

export type JournalSourceType =
  | 'crm_invoice'
  | 'crm_payment'
  | 'project_expense'
  | 'project_income'
  | 'payroll_run';

export interface JournalPostedInfo {
  journalPosted: boolean;
  journalEntryId: string | null;
  journalEntryNumber: string | null;
}

@Injectable()
export class AccountingJournalLookupService {
  constructor(private readonly prisma: PrismaService) {}

  async getPostedMap(
    tenantId: string,
    sourceType: JournalSourceType,
    sourceIds: string[],
  ): Promise<
    Map<string, { journalEntryId: string; journalEntryNumber: string }>
  > {
    if (!sourceIds.length) {
      return new Map();
    }

    const entries = await this.prisma.accountingJournalEntry.findMany({
      where: {
        tenantId,
        sourceType,
        sourceId: { in: sourceIds },
        status: 'posted',
      },
      select: {
        sourceId: true,
        id: true,
        entryNumber: true,
      },
    });

    return new Map(
      entries
        .filter((entry) => entry.sourceId)
        .map((entry) => [
          entry.sourceId!,
          {
            journalEntryId: entry.id,
            journalEntryNumber: entry.entryNumber,
          },
        ]),
    );
  }

  enrichWithJournal<T extends { id: string }>(
    rows: T[],
    postedMap: Map<
      string,
      { journalEntryId: string; journalEntryNumber: string }
    >,
  ): Array<T & JournalPostedInfo> {
    return rows.map((row) => {
      const posted = postedMap.get(row.id);
      return {
        ...row,
        journalPosted: Boolean(posted),
        journalEntryId: posted?.journalEntryId ?? null,
        journalEntryNumber: posted?.journalEntryNumber ?? null,
      };
    });
  }
}
