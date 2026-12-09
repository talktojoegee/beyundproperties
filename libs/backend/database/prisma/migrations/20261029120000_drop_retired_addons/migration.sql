-- Retire Content Creator, Logistics, Memo, Workflow, PDF Annotation, and Timesheet.
-- Catalog rows, entitlements, permissions, and feature tables are removed.
-- Historical create migrations are left in place; this drop is the forward path.

DELETE FROM "tenant_addons" ta
USING "addons" a
WHERE a."slug" IN (
  'content-creator',
  'logistics',
  'memo',
  'workflow',
  'pdf-annotation',
  'timesheet',
  'visitors',
  'messaging'
)
  AND ta."addon_id" = a."id";

DELETE FROM "addon_dependencies" ad
USING "addons" a
WHERE a."slug" IN (
  'content-creator',
  'logistics',
  'memo',
  'workflow',
  'pdf-annotation',
  'timesheet',
  'visitors',
  'messaging'
)
  AND (ad."addon_id" = a."id" OR ad."depends_on_id" = a."id");

DELETE FROM "addons"
WHERE "slug" IN (
  'content-creator',
  'logistics',
  'memo',
  'workflow',
  'pdf-annotation',
  'timesheet',
  'visitors',
  'messaging'
);

DELETE FROM "permissions"
WHERE "module" IN (
  'content-creator',
  'logistics',
  'memo',
  'workflow',
  'pdf-annotation',
  'timesheet',
  'visitors',
  'messaging'
)
  OR "slug" LIKE 'content-creator:%'
  OR "slug" LIKE 'logistics:%'
  OR "slug" LIKE 'memo:%'
  OR "slug" LIKE 'workflow:%'
  OR "slug" LIKE 'pdf-annotation:%'
  OR "slug" LIKE 'timesheet:%'
  OR "slug" LIKE 'visitors:%'
  OR "slug" LIKE 'messaging:%';

DELETE FROM "platform_env_variables"
WHERE "key" LIKE 'CREATOR_%';

DROP TABLE IF EXISTS "workflow_financial_links" CASCADE;
DROP TABLE IF EXISTS "workflow_attachments" CASCADE;
DROP TABLE IF EXISTS "workflow_actions" CASCADE;
DROP TABLE IF EXISTS "workflow_steps" CASCADE;
DROP TABLE IF EXISTS "workflow_sequences" CASCADE;
DROP TABLE IF EXISTS "workflow_delegations" CASCADE;
DROP TABLE IF EXISTS "workflow_authorization_limits" CASCADE;
DROP TABLE IF EXISTS "workflow_requests" CASCADE;
DROP TABLE IF EXISTS "workflow_types" CASCADE;

DROP TABLE IF EXISTS "logistics_delivery_run_shipments" CASCADE;
DROP TABLE IF EXISTS "logistics_delivery_runs" CASCADE;
DROP TABLE IF EXISTS "logistics_delivery_attempts" CASCADE;
DROP TABLE IF EXISTS "logistics_tracking_events" CASCADE;
DROP TABLE IF EXISTS "logistics_shipment_items" CASCADE;
DROP TABLE IF EXISTS "logistics_rider_commissions" CASCADE;
DROP TABLE IF EXISTS "logistics_cod_transactions" CASCADE;
DROP TABLE IF EXISTS "logistics_pricing_rules" CASCADE;
DROP TABLE IF EXISTS "logistics_shipments" CASCADE;
DROP TABLE IF EXISTS "logistics_contacts" CASCADE;
DROP TABLE IF EXISTS "logistics_riders" CASCADE;
DROP TABLE IF EXISTS "logistics_zones" CASCADE;
DROP TABLE IF EXISTS "logistics_hubs" CASCADE;
DROP TABLE IF EXISTS "logistics_settings" CASCADE;

DROP TABLE IF EXISTS "creator_automations" CASCADE;
DROP TABLE IF EXISTS "creator_campaigns" CASCADE;
DROP TABLE IF EXISTS "creator_engagement_items" CASCADE;
DROP TABLE IF EXISTS "creator_schedule_slots" CASCADE;
DROP TABLE IF EXISTS "creator_audit_logs" CASCADE;
DROP TABLE IF EXISTS "creator_oauth_states" CASCADE;
DROP TABLE IF EXISTS "creator_publish_jobs" CASCADE;
DROP TABLE IF EXISTS "creator_post_targets" CASCADE;
DROP TABLE IF EXISTS "creator_post_media" CASCADE;
DROP TABLE IF EXISTS "creator_post_variants" CASCADE;
DROP TABLE IF EXISTS "creator_posts" CASCADE;
DROP TABLE IF EXISTS "creator_social_account_group_members" CASCADE;
DROP TABLE IF EXISTS "creator_social_account_groups" CASCADE;
DROP TABLE IF EXISTS "creator_social_accounts" CASCADE;
DROP TABLE IF EXISTS "creator_generation_jobs" CASCADE;
DROP TABLE IF EXISTS "creator_brand_kits" CASCADE;
DROP TABLE IF EXISTS "creator_settings" CASCADE;

DROP TABLE IF EXISTS "office_memo_recipients" CASCADE;
DROP TABLE IF EXISTS "office_memo_departments" CASCADE;
DROP TABLE IF EXISTS "office_memos" CASCADE;

DROP TABLE IF EXISTS "timesheet_manual_entries" CASCADE;
DROP TABLE IF EXISTS "timesheet_periods" CASCADE;
DROP TABLE IF EXISTS "timesheet_settings" CASCADE;

DROP TABLE IF EXISTS "pdf_annotation_comments" CASCADE;
DROP TABLE IF EXISTS "pdf_annotation_shares" CASCADE;
DROP TABLE IF EXISTS "pdf_annotations" CASCADE;
DROP TABLE IF EXISTS "pdf_annotation_documents" CASCADE;

DROP TYPE IF EXISTS "WorkflowRequestStatus";
DROP TYPE IF EXISTS "WorkflowActionType";
DROP TYPE IF EXISTS "WorkflowStepStatus";
DROP TYPE IF EXISTS "WorkflowRoutingMode";
DROP TYPE IF EXISTS "WorkflowFinancialStatus";

DROP TYPE IF EXISTS "LogisticsShipmentStatus";
DROP TYPE IF EXISTS "LogisticsPaymentStatus";
DROP TYPE IF EXISTS "LogisticsCodStatus";
DROP TYPE IF EXISTS "LogisticsPriority";
DROP TYPE IF EXISTS "LogisticsPackageType";
DROP TYPE IF EXISTS "LogisticsRiderStatus";
DROP TYPE IF EXISTS "LogisticsVehicleType";
DROP TYPE IF EXISTS "LogisticsDeliveryAttemptOutcome";
DROP TYPE IF EXISTS "LogisticsHubStatus";
DROP TYPE IF EXISTS "LogisticsDeliveryRunStatus";
DROP TYPE IF EXISTS "LogisticsCommissionType";
DROP TYPE IF EXISTS "LogisticsCodPaymentMethod";
DROP TYPE IF EXISTS "LogisticsCodTxnType";
DROP TYPE IF EXISTS "LogisticsCodTxnStatus";
DROP TYPE IF EXISTS "LogisticsCommissionStatus";
DROP TYPE IF EXISTS "LogisticsContactRole";

DROP TYPE IF EXISTS "CreatorSocialPlatform";
DROP TYPE IF EXISTS "CreatorSocialAccountStatus";
DROP TYPE IF EXISTS "CreatorPostStatus";
DROP TYPE IF EXISTS "CreatorPublishJobStatus";
DROP TYPE IF EXISTS "CreatorAuditAction";
DROP TYPE IF EXISTS "CreatorEngagementType";
DROP TYPE IF EXISTS "CreatorEngagementStatus";
DROP TYPE IF EXISTS "CreatorCampaignStatus";
DROP TYPE IF EXISTS "CreatorAutomationTrigger";
DROP TYPE IF EXISTS "CreatorAutomationAction";
DROP TYPE IF EXISTS "creator_generation_status";

DROP TYPE IF EXISTS "OfficeMemoKind";
DROP TYPE IF EXISTS "OfficeMemoPriority";
DROP TYPE IF EXISTS "OfficeMemoStatus";
DROP TYPE IF EXISTS "OfficeMemoAudience";

DROP TYPE IF EXISTS "TimesheetPeriodStatus";

DROP TYPE IF EXISTS "PdfAnnotationDocumentStatus";
DROP TYPE IF EXISTS "PdfAnnotationShareRole";
