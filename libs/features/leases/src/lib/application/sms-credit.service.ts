import { Injectable } from '@nestjs/common';
import { BulkSmsService } from '@saas/addon-bulk-sms';
import { retailerSmsCost, smsPages } from '@saas/addon-bulk-sms';

@Injectable()
export class SmsCreditService {
  constructor(private readonly bulkSms: BulkSmsService) {}

  async getBalance(tenantId: string): Promise<number> {
    const summary = await this.bulkSms.walletSummary(tenantId);
    return summary.balance;
  }

  /** True if wallet covers at least one single-page SMS. */
  async hasSufficientBalance(tenantId: string, units = 1): Promise<boolean> {
    const balance = await this.getBalance(tenantId);
    const cost = retailerSmsCost(1).totalCost * units;
    return balance >= cost;
  }

  costForMessage(message: string, recipientCount = 1): number {
    const pages = smsPages(message);
    return retailerSmsCost(pages).totalCost * recipientCount;
  }

  async hasSufficientBalanceForMessage(
    tenantId: string,
    message: string,
    recipientCount = 1,
  ): Promise<boolean> {
    const balance = await this.getBalance(tenantId);
    return balance >= this.costForMessage(message, recipientCount);
  }
}
