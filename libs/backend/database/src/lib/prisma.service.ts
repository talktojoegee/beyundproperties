import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../generated/prisma/client';
import { createTenantScopingExtension } from './extensions/tenant-scoping.extension';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;
  private readonly db: PrismaClient;

  constructor(configService: ConfigService) {
    const connectionString = configService.getOrThrow<string>('DATABASE_URL');
    this.pool = new Pool({ connectionString });
    const adapter = new PrismaPg(this.pool);
    const base = new PrismaClient({ adapter });
    this.db = base.$extends(
      createTenantScopingExtension(),
    ) as unknown as PrismaClient;
  }

  get user() {
    return this.db.user;
  }

  get tenant() {
    return this.db.tenant;
  }

  get tenantMembership() {
    return this.db.tenantMembership;
  }

  get refreshToken() {
    return this.db.refreshToken;
  }

  get userSession() {
    return this.db.userSession;
  }

  get passwordResetToken() {
    return this.db.passwordResetToken;
  }

  get emailVerificationToken() {
    return this.db.emailVerificationToken;
  }

  get permission() {
    return this.db.permission;
  }

  get role() {
    return this.db.role;
  }

  get rolePermission() {
    return this.db.rolePermission;
  }

  get userRole() {
    return this.db.userRole;
  }

  get addon() {
    return this.db.addon;
  }

  get addonDependency() {
    return this.db.addonDependency;
  }

  get tenantAddon() {
    return this.db.tenantAddon;
  }

  get billingCustomer() {
    return this.db.billingCustomer;
  }

  get addonSubscription() {
    return this.db.addonSubscription;
  }

  get property() {
    return this.db.property;
  }

  get propertyStatusOption() {
    return this.db.propertyStatusOption;
  }

  get propertyImage() {
    return this.db.propertyImage;
  }

  get building() {
    return this.db.building;
  }

  get unit() {
    return this.db.unit;
  }

  get owner() {
    return this.db.owner;
  }

  get propertyOwner() {
    return this.db.propertyOwner;
  }

  get resident() {
    return this.db.resident;
  }

  get lease() {
    return this.db.lease;
  }

  get crmPipelineStage() {
    return this.db.crmPipelineStage;
  }

  get crmContact() {
    return this.db.crmContact;
  }

  get crmLead() {
    return this.db.crmLead;
  }

  get crmActivity() {
    return this.db.crmActivity;
  }

  get crmInvoice() {
    return this.db.crmInvoice;
  }

  get crmPayment() {
    return this.db.crmPayment;
  }

  get crmProductCategory() {
    return this.db.crmProductCategory;
  }

  get crmProduct() {
    return this.db.crmProduct;
  }

  get crmStockMovement() {
    return this.db.crmStockMovement;
  }

  get crmInventoryAlert() {
    return this.db.crmInventoryAlert;
  }

  get crmLocation() {
    return this.db.crmLocation;
  }

  get crmInvoiceLineItem() {
    return this.db.crmInvoiceLineItem;
  }

  get crmProductImage() {
    return this.db.crmProductImage;
  }

  get crmProductLocationStock() {
    return this.db.crmProductLocationStock;
  }

  get accountingAccount() {
    return this.db.accountingAccount;
  }

  get accountingJournalEntry() {
    return this.db.accountingJournalEntry;
  }

  get accountingJournalEntryLine() {
    return this.db.accountingJournalEntryLine;
  }

  get accountingBankAccount() {
    return this.db.accountingBankAccount;
  }

  get accountingBankTransaction() {
    return this.db.accountingBankTransaction;
  }

  get accountingSettings() {
    return this.db.accountingSettings;
  }

  get hrDepartment() {
    return this.db.hrDepartment;
  }

  get hrEmployee() {
    return this.db.hrEmployee;
  }

  get hrEmployeeDocument() {
    return this.db.hrEmployeeDocument;
  }

  get hrEmployeeAuditLog() {
    return this.db.hrEmployeeAuditLog;
  }

  get hrEmployeeMediaFolder() {
    return this.db.hrEmployeeMediaFolder;
  }

  get hrEmployeeMediaFile() {
    return this.db.hrEmployeeMediaFile;
  }

  get hrLeaveApplication() {
    return this.db.hrLeaveApplication;
  }

  get hrLeaveType() {
    return this.db.hrLeaveType;
  }

  get hrPublicHoliday() {
    return this.db.hrPublicHoliday;
  }

  get hrPayslip() {
    return this.db.hrPayslip;
  }

  $transaction(
    ...args: Parameters<PrismaClient['$transaction']>
  ): ReturnType<PrismaClient['$transaction']> {
    return this.db.$transaction(...args);
  }

  async onModuleInit(): Promise<void> {
    await this.db.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
    await this.pool.end();
  }
}
