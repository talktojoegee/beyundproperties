export type CommissionTerms = {
  calcMethod: 'flat' | 'rate';
  calcValue: number;
  trigger: 'payment_received' | 'sale_closed';
};

export function resolveCommissionTerms(
  agent: {
    commissionCalcMethod: string;
    commissionValue: { toString(): string };
    commissionTrigger: string;
  },
  assignment?: {
    commissionCalcMethod: string | null;
    commissionValue: { toString(): string } | null;
    commissionTrigger: string | null;
  } | null,
): CommissionTerms {
  return {
    calcMethod: (assignment?.commissionCalcMethod ??
      agent.commissionCalcMethod) as CommissionTerms['calcMethod'],
    calcValue: Number(
      assignment?.commissionValue?.toString() ??
        agent.commissionValue.toString(),
    ),
    trigger: (assignment?.commissionTrigger ??
      agent.commissionTrigger) as CommissionTerms['trigger'],
  };
}

export function calculateCommissionAmount(
  baseAmount: number,
  calcMethod: 'flat' | 'rate',
  calcValue: number,
): number {
  if (calcMethod === 'flat') {
    return Math.round(calcValue * 100) / 100;
  }
  return Math.round(((baseAmount * calcValue) / 100) * 100) / 100;
}

export async function nextAgentReference(
  prefix: string,
  count: () => Promise<number>,
): Promise<string> {
  const seq = (await count()) + 1;
  return `${prefix}-${String(seq).padStart(5, '0')}`;
}
