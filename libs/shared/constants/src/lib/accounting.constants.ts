export type AccountingNavItem = {
  id: string;
  label: string;
  href: string;
  children?: AccountingNavItem[];
};

export const ACCOUNTING_NAV_OPERATIONS: AccountingNavItem[] = [
  { id: 'accounting-overview', label: 'Overview', href: '/accounting' },
  {
    id: 'accounting-accounts',
    label: 'Chart of accounts',
    href: '/accounting/accounts',
  },
  {
    id: 'accounting-journal',
    label: 'Journal',
    href: '/accounting/journal',
    children: [
      {
        id: 'accounting-journal-list',
        label: 'All entries',
        href: '/accounting/journal',
      },
      {
        id: 'accounting-journal-new',
        label: 'New entry',
        href: '/accounting/journal/new',
      },
    ],
  },
  {
    id: 'accounting-postings',
    label: 'Pending postings',
    href: '/accounting/postings',
  },
  {
    id: 'accounting-reconciliation',
    label: 'Reconciliation',
    href: '/accounting/reconciliation',
  },
  {
    id: 'accounting-reports',
    label: 'Reports',
    href: '/accounting/reports',
    children: [
      {
        id: 'accounting-reports-hub',
        label: 'All reports',
        href: '/accounting/reports',
      },
      {
        id: 'accounting-reports-trial-balance',
        label: 'Trial balance',
        href: '/accounting/reports/trial-balance',
      },
      {
        id: 'accounting-reports-general-ledger',
        label: 'General ledger',
        href: '/accounting/reports/general-ledger',
      },
      {
        id: 'accounting-reports-profit-loss',
        label: 'Profit & loss',
        href: '/accounting/reports/profit-loss',
      },
      {
        id: 'accounting-reports-balance-sheet',
        label: 'Balance sheet',
        href: '/accounting/reports/balance-sheet',
      },
    ],
  },
  {
    id: 'accounting-settings',
    label: 'Settings',
    href: '/accounting/settings',
  },
];

export function flattenAccountingNav(
  items: AccountingNavItem[] = ACCOUNTING_NAV_OPERATIONS,
): AccountingNavItem[] {
  const result: AccountingNavItem[] = [];
  for (const item of items) {
    result.push(item);
    if (item.children?.length) {
      result.push(...flattenAccountingNav(item.children));
    }
  }
  return result;
}

export type AccountingDefaultAccountKey =
  | 'cashAccountId'
  | 'accountsReceivableAccountId'
  | 'accountsPayableAccountId'
  | 'revenueAccountId'
  | 'vatAccountId'
  | 'taxAccountId'
  | 'discountAccountId'
  | 'expenseAccountId'
  | 'salaryAccountId'
  | 'costOfGoodsSoldAccountId';

export type AccountingSettingsFieldGroup =
  | 'sales'
  | 'payments'
  | 'payables'
  | 'expenses';

export type AccountingSettingsFieldDefinition = {
  key: AccountingDefaultAccountKey;
  label: string;
  description: string;
  group: AccountingSettingsFieldGroup;
  allowedTypes: Array<'asset' | 'liability' | 'equity' | 'revenue' | 'expense'>;
  systemCode: string;
};

export const ACCOUNTING_SETTINGS_FIELD_GROUPS: Record<
  AccountingSettingsFieldGroup,
  { label: string; description: string }
> = {
  sales: {
    label: 'Invoices & sales',
    description: 'Accounts used when posting CRM invoices to the ledger',
  },
  payments: {
    label: 'Customer payments',
    description: 'Accounts used when recording CRM payment receipts',
  },
  payables: {
    label: 'Vendor payments',
    description: 'Accounts for supplier bills and disbursements',
  },
  expenses: {
    label: 'Expenses & payroll',
    description: 'Default accounts for operating costs and salaries',
  },
};

export const ACCOUNTING_SETTINGS_FIELD_META: Record<
  AccountingDefaultAccountKey,
  Omit<AccountingSettingsFieldDefinition, 'key' | 'group'> & {
    group: AccountingSettingsFieldGroup;
    label: string;
  }
> = {
  cashAccountId: {
    label: 'Cash & bank',
    description:
      'Customer payments, vendor disbursements, and bank reconciliation',
    group: 'payments',
    allowedTypes: ['asset'],
    systemCode: '1010',
  },
  accountsReceivableAccountId: {
    label: 'Accounts receivable',
    description: 'CRM invoice posting (debit) and payment allocation (credit)',
    group: 'sales',
    allowedTypes: ['asset'],
    systemCode: '1100',
  },
  accountsPayableAccountId: {
    label: 'Accounts payable',
    description: 'Vendor bills and supplier payment postings',
    group: 'payables',
    allowedTypes: ['liability'],
    systemCode: '2200',
  },
  revenueAccountId: {
    label: 'Sales revenue',
    description: 'Credited when CRM invoices are posted',
    group: 'sales',
    allowedTypes: ['revenue'],
    systemCode: '4100',
  },
  vatAccountId: {
    label: 'VAT',
    description: 'Credited for VAT on CRM invoices',
    group: 'sales',
    allowedTypes: ['liability'],
    systemCode: '2100',
  },
  taxAccountId: {
    label: 'Tax',
    description: 'Other tax liabilities such as withholding tax',
    group: 'sales',
    allowedTypes: ['liability'],
    systemCode: '2110',
  },
  discountAccountId: {
    label: 'Sales discounts',
    description: 'Debited when an invoice includes a discount',
    group: 'sales',
    allowedTypes: ['revenue', 'expense'],
    systemCode: '4190',
  },
  expenseAccountId: {
    label: 'Operating expenses',
    description: 'Default account for general operating costs',
    group: 'expenses',
    allowedTypes: ['expense'],
    systemCode: '5200',
  },
  salaryAccountId: {
    label: 'Salaries & wages',
    description: 'Default account for payroll and salary postings',
    group: 'expenses',
    allowedTypes: ['expense'],
    systemCode: '5310',
  },
  costOfGoodsSoldAccountId: {
    label: 'Cost of goods sold',
    description: 'Default COGS account for inventory-related costs',
    group: 'expenses',
    allowedTypes: ['expense'],
    systemCode: '5100',
  },
};

export const ACCOUNTING_SETTINGS_FORM_GROUPS: Array<{
  id: AccountingSettingsFieldGroup;
  fieldKeys: AccountingDefaultAccountKey[];
}> = [
  {
    id: 'sales',
    fieldKeys: [
      'accountsReceivableAccountId',
      'revenueAccountId',
      'vatAccountId',
      'taxAccountId',
      'discountAccountId',
    ],
  },
  {
    id: 'payments',
    fieldKeys: ['cashAccountId'],
  },
  {
    id: 'payables',
    fieldKeys: ['accountsPayableAccountId'],
  },
  {
    id: 'expenses',
    fieldKeys: [
      'expenseAccountId',
      'salaryAccountId',
      'costOfGoodsSoldAccountId',
    ],
  },
];

export const ACCOUNTING_SETTINGS_UNIQUE_FIELDS = [
  'cashAccountId',
  'accountsReceivableAccountId',
  'accountsPayableAccountId',
  'revenueAccountId',
  'vatAccountId',
  'taxAccountId',
  'discountAccountId',
  'expenseAccountId',
  'salaryAccountId',
  'costOfGoodsSoldAccountId',
] as const satisfies readonly AccountingDefaultAccountKey[];
