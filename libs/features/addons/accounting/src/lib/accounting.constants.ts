export const SYSTEM_ACCOUNT_CODES = {
  CASH: '1010',
  ACCOUNTS_RECEIVABLE: '1100',
  ACCOUNTS_PAYABLE: '2200',
  VAT_PAYABLE: '2100',
  TAX_PAYABLE: '2110',
  OWNERS_EQUITY: '3000',
  SALES_REVENUE: '4100',
  SALES_DISCOUNT: '4190',
  COST_OF_GOODS_SOLD: '5100',
  OPERATING_EXPENSES: '5200',
  SALARY_EXPENSE: '5310',
} as const;

export const DEFAULT_CHART_OF_ACCOUNTS = [
  {
    code: SYSTEM_ACCOUNT_CODES.CASH,
    name: 'Cash & Bank',
    type: 'asset' as const,
    description: 'Cash on hand and bank balances',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.ACCOUNTS_RECEIVABLE,
    name: 'Accounts Receivable',
    type: 'asset' as const,
    description: 'Amounts owed by customers',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.VAT_PAYABLE,
    name: 'VAT Payable',
    type: 'liability' as const,
    description: 'Output VAT collected on sales',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.TAX_PAYABLE,
    name: 'Tax Payable',
    type: 'liability' as const,
    description: 'Withholding and other tax liabilities',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.ACCOUNTS_PAYABLE,
    name: 'Accounts Payable',
    type: 'liability' as const,
    description: 'Amounts owed to suppliers and vendors',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.OWNERS_EQUITY,
    name: "Owner's Equity",
    type: 'equity' as const,
    description: 'Owner capital and retained earnings',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.SALES_REVENUE,
    name: 'Sales Revenue',
    type: 'revenue' as const,
    description: 'Income from goods and services sold',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.SALES_DISCOUNT,
    name: 'Sales Discounts',
    type: 'revenue' as const,
    description: 'Discounts and allowances on sales',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.COST_OF_GOODS_SOLD,
    name: 'Cost of Goods Sold',
    type: 'expense' as const,
    description: 'Direct costs of products sold',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.OPERATING_EXPENSES,
    name: 'Operating Expenses',
    type: 'expense' as const,
    description: 'General operating costs',
  },
  {
    code: SYSTEM_ACCOUNT_CODES.SALARY_EXPENSE,
    name: 'Salaries & Wages',
    type: 'expense' as const,
    description: 'Payroll and salary expenses',
  },
];

export const DEBIT_NORMAL_TYPES = new Set(['asset', 'expense']);
export const CREDIT_NORMAL_TYPES = new Set(['liability', 'equity', 'revenue']);
