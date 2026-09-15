import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { existsSync, readFileSync } from 'fs';
import { Pool, type PoolConfig } from 'pg';
import { PrismaClient, Prisma } from '../generated/prisma/client';
import { createTenantScopingExtension } from './extensions/tenant-scoping.extension';

function buildPoolConfig(connectionString: string): PoolConfig {
  const wantsSsl = /([?&])sslmode=(require|verify-ca|verify-full)/i.test(
    connectionString,
  );
  if (!wantsSsl) {
    return { connectionString };
  }

  // Amazon RDS presents a cert chain that Node/Alpine does not trust by default.
  // Prefer the RDS global CA bundle (baked into the API image); allow opt-out via env.
  const rejectUnauthorized =
    process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false';
  const caPath =
    process.env.RDS_CA_BUNDLE_PATH ?? '/etc/ssl/certs/rds-global-bundle.pem';
  const ca = existsSync(caPath) ? readFileSync(caPath, 'utf8') : undefined;

  return {
    connectionString,
    ssl: {
      rejectUnauthorized: ca ? rejectUnauthorized : false,
      ...(ca ? { ca } : {}),
    },
  };
}

@Injectable()
export class PrismaService implements OnModuleDestroy, OnModuleInit {
  private readonly pool: Pool;
  private readonly db: PrismaClient;

  constructor(configService: ConfigService) {
    const connectionString = configService.getOrThrow<string>('DATABASE_URL');
    this.pool = new Pool(buildPoolConfig(connectionString));
    const adapter = new PrismaPg(this.pool);
    const base = new PrismaClient({ adapter });
    this.db = base.$extends(
      createTenantScopingExtension(),
    ) as unknown as PrismaClient;
  }

  get user() {
    return this.db.user;
  }

  get userOAuthAccount() {
    return this.db.userOAuthAccount;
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

  get authAttempt() {
    return this.db.authAttempt;
  }

  get apiRequestLog() {
    return this.db.apiRequestLog;
  }

  poolStats() {
    return {
      total: this.pool.totalCount,
      idle: this.pool.idleCount,
      waiting: this.pool.waitingCount,
    };
  }

  async pingDatabase(): Promise<number> {
    const started = Date.now();
    await this.db.$queryRaw`SELECT 1`;
    return Date.now() - started;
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

  get addonSubscriptionPeriod() {
    return this.db.addonSubscriptionPeriod;
  }

  get property() {
    return this.db.property;
  }

  get propertyEstate() {
    return this.db.propertyEstate;
  }

  get propertyStatusOption() {
    return this.db.propertyStatusOption;
  }

  get propertyKindOption() {
    return this.db.propertyKindOption;
  }

  get propertyCategoryOption() {
    return this.db.propertyCategoryOption;
  }

  get propertyImage() {
    return this.db.propertyImage;
  }

  get propertyListing() {
    return this.db.propertyListing;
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

  get propertyOwnershipEvent() {
    return this.db.propertyOwnershipEvent;
  }

  get propertyOwnershipDocument() {
    return this.db.propertyOwnershipDocument;
  }

  get propertyOwnershipRequest() {
    return this.db.propertyOwnershipRequest;
  }

  get propertyOwnershipAuditLog() {
    return this.db.propertyOwnershipAuditLog;
  }

  get geoState() {
    return this.db.geoState;
  }

  get geoLga() {
    return this.db.geoLga;
  }

  get resident() {
    return this.db.resident;
  }

  get lease() {
    return this.db.lease;
  }

  get leasePayment() {
    return this.db.leasePayment;
  }

  get leaseFeeLineItem() {
    return this.db.leaseFeeLineItem;
  }

  get tenancyFeeTypeOption() {
    return this.db.tenancyFeeTypeOption;
  }

  get tenancySettings() {
    return this.db.tenancySettings;
  }

  get crmPipelineStage() {
    return this.db.crmPipelineStage;
  }

  get crmContact() {
    return this.db.crmContact;
  }

  get crmContactDocument() {
    return this.db.crmContactDocument;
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

  get hrEmployeeMediaShare() {
    return this.db.hrEmployeeMediaShare;
  }

  get tenantMediaFolder() {
    return this.db.tenantMediaFolder;
  }

  get tenantMediaFile() {
    return this.db.tenantMediaFile;
  }

  get tenantMediaShare() {
    return this.db.tenantMediaShare;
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

  get hrAttendanceEntry() {
    return this.db.hrAttendanceEntry;
  }

  get hrAttendanceSettings() {
    return this.db.hrAttendanceSettings;
  }

  get timesheetSettings() {
    return this.db.timesheetSettings;
  }

  get timesheetPeriod() {
    return this.db.timesheetPeriod;
  }

  get timesheetManualEntry() {
    return this.db.timesheetManualEntry;
  }

  get hrPayslip() {
    return this.db.hrPayslip;
  }

  get payrollSettings() {
    return this.db.payrollSettings;
  }

  get payrollRun() {
    return this.db.payrollRun;
  }

  get payrollTaxBand() {
    return this.db.payrollTaxBand;
  }

  get payrollTaxRelief() {
    return this.db.payrollTaxRelief;
  }

  get payrollStatutoryDeduction() {
    return this.db.payrollStatutoryDeduction;
  }

  get payrollSalaryStructure() {
    return this.db.payrollSalaryStructure;
  }

  get payrollSalaryStructureComponent() {
    return this.db.payrollSalaryStructureComponent;
  }

  get project() {
    return this.db.project;
  }

  get projectMember() {
    return this.db.projectMember;
  }

  get projectMilestone() {
    return this.db.projectMilestone;
  }

  get projectTask() {
    return this.db.projectTask;
  }

  get projectTaskComment() {
    return this.db.projectTaskComment;
  }

  get projectExpense() {
    return this.db.projectExpense;
  }

  get projectIncome() {
    return this.db.projectIncome;
  }

  get calendarEntry() {
    return this.db.calendarEntry;
  }

  get chatRoom() {
    return this.db.chatRoom;
  }

  get chatRoomMember() {
    return this.db.chatRoomMember;
  }

  get chatMessage() {
    return this.db.chatMessage;
  }

  get chatMessageAttachment() {
    return this.db.chatMessageAttachment;
  }

  get officeMemo() {
    return this.db.officeMemo;
  }

  get officeMemoDepartment() {
    return this.db.officeMemoDepartment;
  }

  get officeMemoRecipient() {
    return this.db.officeMemoRecipient;
  }

  get inAppNotification() {
    return this.db.inAppNotification;
  }

  get workflowType() {
    return this.db.workflowType;
  }

  get workflowRequest() {
    return this.db.workflowRequest;
  }

  get workflowStep() {
    return this.db.workflowStep;
  }

  get workflowAction() {
    return this.db.workflowAction;
  }

  get workflowAttachment() {
    return this.db.workflowAttachment;
  }

  get workflowDelegation() {
    return this.db.workflowDelegation;
  }

  get workflowAuthorizationLimit() {
    return this.db.workflowAuthorizationLimit;
  }

  get workflowFinancialLink() {
    return this.db.workflowFinancialLink;
  }

  get workflowSequence() {
    return this.db.workflowSequence;
  }

  get aiTenantSettings() {
    return this.db.aiTenantSettings;
  }

  get aiConversation() {
    return this.db.aiConversation;
  }

  get aiMessage() {
    return this.db.aiMessage;
  }

  get aiToolCall() {
    return this.db.aiToolCall;
  }

  get aiActionConfirmation() {
    return this.db.aiActionConfirmation;
  }

  get aiUsageRecord() {
    return this.db.aiUsageRecord;
  }

  get aiAuditLog() {
    return this.db.aiAuditLog;
  }

  get aiKnowledgeDocument() {
    return this.db.aiKnowledgeDocument;
  }

  get aiKnowledgeChunk() {
    return this.db.aiKnowledgeChunk;
  }

  get aiCreditBalance() {
    return this.db.aiCreditBalance;
  }

  get aiCreditTransaction() {
    return this.db.aiCreditTransaction;
  }

  get aiCreditPack() {
    return this.db.aiCreditPack;
  }

  get aiCreditSettings() {
    return this.db.aiCreditSettings;
  }

  get propertyAgent() {
    return this.db.propertyAgent;
  }

  get propertyAgentTerritory() {
    return this.db.propertyAgentTerritory;
  }

  get propertyAgentAssignment() {
    return this.db.propertyAgentAssignment;
  }

  get propertyAgentCommission() {
    return this.db.propertyAgentCommission;
  }

  get propertyAgentPayout() {
    return this.db.propertyAgentPayout;
  }

  get propertyAgentVisit() {
    return this.db.propertyAgentVisit;
  }

  get modelProvider() {
    return this.db.modelProvider;
  }

  get modelResolution() {
    return this.db.modelResolution;
  }

  get modelAspectRatio() {
    return this.db.modelAspectRatio;
  }

  get modelFeature() {
    return this.db.modelFeature;
  }

  get modelFamily() {
    return this.db.modelFamily;
  }

  get modelRegistryEntry() {
    return this.db.modelRegistryEntry;
  }

  get adminAuditTrailLog() {
    return this.db.adminAuditTrailLog;
  }

  get adminUser() {
    return this.db.adminUser;
  }

  get adminUserRole() {
    return this.db.adminUserRole;
  }

  get adminSession() {
    return this.db.adminSession;
  }

  get platformAdminActivityLog() {
    return this.db.platformAdminActivityLog;
  }

  get platformConfig() {
    return this.db.platformConfig;
  }

  get platformEnvVariable() {
    return this.db.platformEnvVariable;
  }

  get emailTemplate() {
    return this.db.emailTemplate;
  }

  get emailAutomation() {
    return this.db.emailAutomation;
  }

  get emailDeliveryLog() {
    return this.db.emailDeliveryLog;
  }

  get industry() {
    return this.db.industry;
  }

  get smsWallet() {
    return this.db.smsWallet;
  }

  get smsWalletTransaction() {
    return this.db.smsWalletTransaction;
  }

  get smsPhoneGroup() {
    return this.db.smsPhoneGroup;
  }

  get smsSenderId() {
    return this.db.smsSenderId;
  }

  get bulkSmsMessage() {
    return this.db.bulkSmsMessage;
  }

  get bulkSmsSchedule() {
    return this.db.bulkSmsSchedule;
  }

  get logisticsSettings() {
    return this.db.logisticsSettings;
  }

  get logisticsShipment() {
    return this.db.logisticsShipment;
  }

  get logisticsShipmentItem() {
    return this.db.logisticsShipmentItem;
  }

  get logisticsTrackingEvent() {
    return this.db.logisticsTrackingEvent;
  }

  get logisticsRider() {
    return this.db.logisticsRider;
  }

  get logisticsDeliveryAttempt() {
    return this.db.logisticsDeliveryAttempt;
  }

  get logisticsHub() {
    return this.db.logisticsHub;
  }

  get logisticsZone() {
    return this.db.logisticsZone;
  }

  get logisticsDeliveryRun() {
    return this.db.logisticsDeliveryRun;
  }

  get logisticsDeliveryRunShipment() {
    return this.db.logisticsDeliveryRunShipment;
  }

  get logisticsPricingRule() {
    return this.db.logisticsPricingRule;
  }

  get logisticsCodTransaction() {
    return this.db.logisticsCodTransaction;
  }

  get logisticsRiderCommission() {
    return this.db.logisticsRiderCommission;
  }

  get logisticsContact() {
    return this.db.logisticsContact;
  }

  get creatorSettings() {
    return this.db.creatorSettings;
  }

  get creatorBrandKit() {
    return this.db.creatorBrandKit;
  }

  get creatorSocialAccount() {
    return this.db.creatorSocialAccount;
  }

  get creatorSocialAccountGroup() {
    return this.db.creatorSocialAccountGroup;
  }

  get creatorSocialAccountGroupMember() {
    return this.db.creatorSocialAccountGroupMember;
  }

  get creatorPost() {
    return this.db.creatorPost;
  }

  get creatorPostVariant() {
    return this.db.creatorPostVariant;
  }

  get creatorPostMedia() {
    return this.db.creatorPostMedia;
  }

  get creatorPostTarget() {
    return this.db.creatorPostTarget;
  }

  get creatorPublishJob() {
    return this.db.creatorPublishJob;
  }

  get creatorOAuthState() {
    return this.db.creatorOAuthState;
  }

  get creatorAuditLog() {
    return this.db.creatorAuditLog;
  }

  get creatorScheduleSlot() {
    return this.db.creatorScheduleSlot;
  }

  get creatorEngagementItem() {
    return this.db.creatorEngagementItem;
  }

  get creatorCampaign() {
    return this.db.creatorCampaign;
  }

  get creatorAutomation() {
    return this.db.creatorAutomation;
  }

  get creatorGenerationJob() {
    return this.db.creatorGenerationJob;
  }

  get supportTicket() {
    return this.db.supportTicket;
  }

  get supportTicketMessage() {
    return this.db.supportTicketMessage;
  }

  $transaction<R>(
    fn: (prisma: Prisma.TransactionClient) => Promise<R>,
    options?: {
      maxWait?: number;
      timeout?: number;
      isolationLevel?: Prisma.TransactionIsolationLevel;
    },
  ): Promise<R>;
  $transaction<P extends Prisma.PrismaPromise<unknown>[]>(
    arg: [...P],
    options?: {
      isolationLevel?: Prisma.TransactionIsolationLevel;
    },
  ): Promise<{ [K in keyof P]: Awaited<P[K]> }>;
  $transaction(...args: unknown[]): unknown {
    return (this.db.$transaction as (...a: unknown[]) => unknown)(...args);
  }

  async onModuleInit(): Promise<void> {
    await this.db.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.db.$disconnect();
    await this.pool.end();
  }
}
