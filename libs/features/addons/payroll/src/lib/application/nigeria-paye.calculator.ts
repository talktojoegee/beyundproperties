import {
  NIGERIA_DEFAULT_MINIMUM_WAGE_MONTHLY,
  NIGERIA_DEFAULT_NHF_RATE,
  NIGERIA_DEFAULT_NHIS_EMPLOYEE_RATE,
  NIGERIA_DEFAULT_PENSION_EMPLOYEE_RATE,
  NIGERIA_DEFAULT_PENSION_EMPLOYER_RATE,
  NIGERIA_PIT_BANDS_2026,
  NIGERIA_RENT_RELIEF_CAP,
  NIGERIA_RENT_RELIEF_RATE,
} from '@saas/constants';

export interface NigeriaPayeInput {
  basicSalary: number;
  housingAllowance?: number;
  transportAllowance?: number;
  otherAllowances?: number;
  annualRentPaid?: number;
  nhfEnabled?: boolean;
  nhisEnabled?: boolean;
  taxExempt?: boolean;
  taxStatus?: string | null;
  minimumWageMonthly?: number;
  pensionEmployeeRate?: number;
  pensionEmployerRate?: number;
  nhfRate?: number;
  nhisEmployeeRate?: number;
  enablePension?: boolean;
  enableNhf?: boolean;
  enableNhis?: boolean;
  pensionCalcBase?: string;
  otherDeductions?: number;
  taxBands?: Array<{ upperLimit: number; rate: number }>;
}

export interface NigeriaPayeBreakdown {
  basicSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowances: number;
  monthlyGross: number;
  pensionableEmoluments: number;
  pensionEmployee: number;
  pensionEmployer: number;
  nhf: number;
  nhis: number;
  annualGross: number;
  annualRentRelief: number;
  annualStatutoryDeductions: number;
  annualTaxableIncome: number;
  annualPaye: number;
  monthlyPaye: number;
  monthlyNetPay: number;
  taxExemptReason: string | null;
  taxRegime: 'nta_2026';
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateAnnualPaye(
  taxableAnnualIncome: number,
  bands: Array<{ upperLimit: number; rate: number }> = [...NIGERIA_PIT_BANDS_2026],
): number {
  if (taxableAnnualIncome <= 0) {
    return 0;
  }

  let remaining = taxableAnnualIncome;
  let previousLimit = 0;
  let tax = 0;

  for (const band of bands) {
    const bandWidth =
      band.upperLimit === Number.POSITIVE_INFINITY
        ? remaining
        : Math.max(band.upperLimit - previousLimit, 0);

    const taxableInBand = Math.min(remaining, bandWidth);
    tax += taxableInBand * band.rate;
    remaining -= taxableInBand;
    previousLimit = band.upperLimit;

    if (remaining <= 0) {
      break;
    }
  }

  return roundMoney(tax);
}

export function calculateNigeriaPaye(
  input: NigeriaPayeInput,
): NigeriaPayeBreakdown {
  const basicSalary = Math.max(input.basicSalary ?? 0, 0);
  const housingAllowance = Math.max(input.housingAllowance ?? 0, 0);
  const transportAllowance = Math.max(input.transportAllowance ?? 0, 0);
  const otherAllowances = Math.max(input.otherAllowances ?? 0, 0);
  const minimumWageMonthly =
    input.minimumWageMonthly ?? NIGERIA_DEFAULT_MINIMUM_WAGE_MONTHLY;
  const pensionEmployeeRate =
    input.pensionEmployeeRate ?? NIGERIA_DEFAULT_PENSION_EMPLOYEE_RATE;
  const pensionEmployerRate =
    input.pensionEmployerRate ?? NIGERIA_DEFAULT_PENSION_EMPLOYER_RATE;
  const nhfRate = input.nhfRate ?? NIGERIA_DEFAULT_NHF_RATE;
  const nhisEmployeeRate =
    input.nhisEmployeeRate ?? NIGERIA_DEFAULT_NHIS_EMPLOYEE_RATE;

  const monthlyGross = roundMoney(
    basicSalary + housingAllowance + transportAllowance + otherAllowances,
  );

  const pensionBase =
    input.pensionCalcBase === 'basic'
      ? basicSalary
      : roundMoney(basicSalary + housingAllowance + transportAllowance);
  const pensionableEmoluments = pensionBase;
  const pensionEmployee =
    input.enablePension === false
      ? 0
      : roundMoney(pensionableEmoluments * pensionEmployeeRate);
  const pensionEmployer =
    input.enablePension === false
      ? 0
      : roundMoney(pensionableEmoluments * pensionEmployerRate);
  const nhf =
    input.enableNhf === false || input.nhfEnabled === false
      ? 0
      : roundMoney(monthlyGross * nhfRate);
  const nhis =
    input.enableNhis && input.nhisEnabled
      ? roundMoney(basicSalary * nhisEmployeeRate)
      : 0;

  const annualGross = roundMoney(monthlyGross * 12);
  const annualRentRelief = roundMoney(
    Math.min(
      Math.max(input.annualRentPaid ?? 0, 0) * NIGERIA_RENT_RELIEF_RATE,
      NIGERIA_RENT_RELIEF_CAP,
    ),
  );
  const annualStatutoryDeductions = roundMoney(
    (pensionEmployee + nhf + nhis) * 12,
  );
  const annualTaxableIncome = roundMoney(
    Math.max(annualGross - annualStatutoryDeductions - annualRentRelief, 0),
  );

  let taxExemptReason: string | null = null;
  let annualPaye = 0;
  const isTaxExempt =
    input.taxExempt === true ||
    input.taxStatus === 'exempt' ||
    basicSalary <= 0;

  if (isTaxExempt) {
    taxExemptReason =
      input.taxStatus === 'exempt'
        ? 'Employee marked tax exempt'
        : basicSalary <= 0
          ? 'No salary configured'
          : 'Employee marked tax exempt';
  } else if (monthlyGross <= minimumWageMonthly) {
    taxExemptReason = 'Income at or below national minimum wage';
  } else {
    annualPaye = calculateAnnualPaye(
      annualTaxableIncome,
      input.taxBands ?? [...NIGERIA_PIT_BANDS_2026],
    );
  }

  const otherDeductions = Math.max(input.otherDeductions ?? 0, 0);
  const monthlyPaye = roundMoney(annualPaye / 12);
  const monthlyNetPay = roundMoney(
    monthlyGross - pensionEmployee - nhf - nhis - monthlyPaye - otherDeductions,
  );

  return {
    basicSalary,
    housingAllowance,
    transportAllowance,
    otherAllowances,
    monthlyGross,
    pensionableEmoluments,
    pensionEmployee,
    pensionEmployer,
    nhf,
    nhis,
    annualGross,
    annualRentRelief,
    annualStatutoryDeductions,
    annualTaxableIncome,
    annualPaye,
    monthlyPaye,
    monthlyNetPay,
    taxExemptReason,
    taxRegime: 'nta_2026',
  };
}
