import { calculateAnnualPaye, calculateNigeriaPaye } from './nigeria-paye.calculator';

describe('Nigeria PAYE calculator (NTA 2026)', () => {
  it('exempts income at or below minimum wage', () => {
    const result = calculateNigeriaPaye({
      basicSalary: 70_000,
      minimumWageMonthly: 70_000,
    });

    expect(result.monthlyPaye).toBe(0);
    expect(result.taxExemptReason).toContain('minimum wage');
  });

  it('applies progressive annual bands and returns monthly PAYE', () => {
    // Example from public guidance: ~N3.1M annual taxable after deductions.
    const annualTaxable = 3_102_000;
    const annualPaye = calculateAnnualPaye(annualTaxable);

    // Band 1: 800k @ 0% = 0
    // Band 2: 2.2M @ 15% = 330,000
    // Band 3: 102k @ 18% = 18,360
    expect(annualPaye).toBe(348_360);
    expect(Math.round(annualPaye / 12)).toBe(29_030);
  });

  it('includes pension, NHF, NHIS and rent relief before tax', () => {
    const result = calculateNigeriaPaye({
      basicSalary: 500_000,
      housingAllowance: 150_000,
      transportAllowance: 50_000,
      annualRentPaid: 1_200_000,
      nhfEnabled: true,
      nhisEnabled: true,
    });

    expect(result.pensionEmployee).toBe(56_000);
    expect(result.nhf).toBe(17_500);
    expect(result.nhis).toBe(25_000);
    expect(result.annualRentRelief).toBe(240_000);
    expect(result.monthlyGross).toBe(700_000);
    expect(result.monthlyNetPay).toBeLessThan(result.monthlyGross);
    expect(result.monthlyPaye).toBeGreaterThan(0);
  });
});
