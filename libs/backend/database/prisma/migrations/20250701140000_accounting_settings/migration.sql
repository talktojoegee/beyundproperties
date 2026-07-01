-- Accounting default account settings per tenant
CREATE TABLE "accounting_settings" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "cash_account_id" UUID,
    "accounts_receivable_account_id" UUID,
    "accounts_payable_account_id" UUID,
    "revenue_account_id" UUID,
    "vat_account_id" UUID,
    "tax_account_id" UUID,
    "discount_account_id" UUID,
    "expense_account_id" UUID,
    "salary_account_id" UUID,
    "cogs_account_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "accounting_settings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "accounting_settings_tenant_id_key" ON "accounting_settings"("tenant_id");
CREATE INDEX "idx_accounting_settings_tenant" ON "accounting_settings"("tenant_id");

ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_cash_account_id_fkey" FOREIGN KEY ("cash_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_accounts_receivable_account_id_fkey" FOREIGN KEY ("accounts_receivable_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_accounts_payable_account_id_fkey" FOREIGN KEY ("accounts_payable_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_revenue_account_id_fkey" FOREIGN KEY ("revenue_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_vat_account_id_fkey" FOREIGN KEY ("vat_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_tax_account_id_fkey" FOREIGN KEY ("tax_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_discount_account_id_fkey" FOREIGN KEY ("discount_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_expense_account_id_fkey" FOREIGN KEY ("expense_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_salary_account_id_fkey" FOREIGN KEY ("salary_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "accounting_settings" ADD CONSTRAINT "accounting_settings_cogs_account_id_fkey" FOREIGN KEY ("cogs_account_id") REFERENCES "accounting_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
