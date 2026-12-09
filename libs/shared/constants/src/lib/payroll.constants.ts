export type PayrollNavItem = {
  id: string;
  label: string;
  href: string;
};

/** Payroll sidebar section. */
export const PAYROLL_NAV_OPERATIONS: PayrollNavItem[] = [
  { id: 'payroll-settings', label: 'Settings', href: '/payroll/settings' },
  { id: 'payroll-tax-bands', label: 'Tax Bands', href: '/payroll/tax-bands' },
  {
    id: 'payroll-tax-reliefs',
    label: 'Tax Reliefs',
    href: '/payroll/tax-reliefs',
  },
  {
    id: 'payroll-deductions',
    label: 'Deductions',
    href: '/payroll/deductions',
  },
  {
    id: 'payroll-salary-structures',
    label: 'Salary Structures',
    href: '/payroll/salary-structures',
  },
  { id: 'payroll-runs', label: 'Payroll Runs', href: '/payroll/runs' },
];

export type PayrollGlAccountSeed = {
  code: string;
  name: string;
  type: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
  description: string;
  settingsKey:
    | 'glSalaryExpense'
    | 'glSalaryPayable'
    | 'glPayePayable'
    | 'glPensionPayable'
    | 'glNhfPayable'
    | 'glNhisPayable';
};

/** Default GL accounts seeded into the chart of accounts when payroll is activated. */
export const PAYROLL_DEFAULT_GL_ACCOUNTS: PayrollGlAccountSeed[] = [
  {
    code: '5210',
    name: 'Salaries & Wages',
    type: 'expense',
    description: 'Payroll salary and wage expenses',
    settingsKey: 'glSalaryExpense',
  },
  {
    code: '2110',
    name: 'Accounts Payable',
    type: 'liability',
    description: 'Net salaries owed to employees',
    settingsKey: 'glSalaryPayable',
  },
  {
    code: '2170',
    name: 'Income Tax Payable',
    type: 'liability',
    description: 'PAYE tax withheld and payable to tax authority',
    settingsKey: 'glPayePayable',
  },
  {
    code: '2180',
    name: 'Pension Payable',
    type: 'liability',
    description: 'Employee and employer pension contributions payable',
    settingsKey: 'glPensionPayable',
  },
  {
    code: '2190',
    name: 'NHF Payable',
    type: 'liability',
    description: 'National Housing Fund deductions payable',
    settingsKey: 'glNhfPayable',
  },
  {
    code: '2195',
    name: 'NHIS Payable',
    type: 'liability',
    description: 'National Health Insurance Scheme deductions payable',
    settingsKey: 'glNhisPayable',
  },
];

export function formatPayrollGlAccountLabel(code: string, name: string) {
  return `${code} — ${name}`;
}

/** Extract account code from a payroll settings GL label (e.g. "5210 — Salaries & Wages"). */
export function parsePayrollGlAccountCode(label: string | null | undefined) {
  if (!label) return null;
  const [code] = label.split('—');
  const normalized = (code ?? label).trim();
  return normalized || null;
}

export const PAYROLL_GL_ACCOUNT_OPTIONS = PAYROLL_DEFAULT_GL_ACCOUNTS.map(
  (account) => formatPayrollGlAccountLabel(account.code, account.name),
);

/** Nigeria Tax Act 2025 (effective 1 Jan 2026) — annual PIT bands. */
export const NIGERIA_PIT_BANDS_2026 = [
  { upperLimit: 800_000, rate: 0 },
  { upperLimit: 3_000_000, rate: 0.15 },
  { upperLimit: 12_000_000, rate: 0.18 },
  { upperLimit: 25_000_000, rate: 0.21 },
  { upperLimit: 50_000_000, rate: 0.23 },
  { upperLimit: Number.POSITIVE_INFINITY, rate: 0.25 },
] as const;

export const NIGERIA_RENT_RELIEF_RATE = 0.2;
export const NIGERIA_RENT_RELIEF_CAP = 500_000;

/** National minimum wage (monthly, NGN) — tax-exempt threshold reference. */
export const NIGERIA_DEFAULT_MINIMUM_WAGE_MONTHLY = 70_000;

export const NIGERIA_DEFAULT_PENSION_EMPLOYEE_RATE = 0.08;
export const NIGERIA_DEFAULT_PENSION_EMPLOYER_RATE = 0.1;
export const NIGERIA_DEFAULT_NHF_RATE = 0.025;
export const NIGERIA_DEFAULT_NHIS_EMPLOYEE_RATE = 0.05;

export const PAYROLL_RUN_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'processed', label: 'Processed' },
  { value: 'approved', label: 'Approved' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
] as const;

export const PAYSLIP_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'approved', label: 'Approved' },
  { value: 'paid', label: 'Paid' },
] as const;

export function getPayrollRunStatusLabel(value: string | null | undefined) {
  if (!value) return null;
  return (
    PAYROLL_RUN_STATUSES.find((item) => item.value === value)?.label ??
    value.replace(/_/g, ' ')
  );
}
