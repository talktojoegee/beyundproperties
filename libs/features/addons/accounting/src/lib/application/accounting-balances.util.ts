import { DEBIT_NORMAL_TYPES } from '../accounting.constants';

export interface AccountBalanceRow {
  accountId: string;
  code: string;
  name: string;
  type: string;
  totalDebit: number;
  totalCredit: number;
  balance: number;
}

export function computeAccountBalance(
  type: string,
  totalDebit: number,
  totalCredit: number,
): number {
  if (DEBIT_NORMAL_TYPES.has(type)) {
    return roundMoney(totalDebit - totalCredit);
  }
  return roundMoney(totalCredit - totalDebit);
}

export function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function validateBalancedLines(
  lines: Array<{ debit: number; credit: number }>,
) {
  const totalDebit = lines.reduce((sum, line) => sum + line.debit, 0);
  const totalCredit = lines.reduce((sum, line) => sum + line.credit, 0);

  if (roundMoney(totalDebit) !== roundMoney(totalCredit)) {
    throw new Error('Debits and credits must balance');
  }

  if (totalDebit <= 0) {
    throw new Error('Journal entry total must be greater than zero');
  }

  for (const line of lines) {
    if (line.debit > 0 && line.credit > 0) {
      throw new Error('A line cannot have both debit and credit');
    }
    if (line.debit === 0 && line.credit === 0) {
      throw new Error('Each line must have a debit or credit amount');
    }
  }
}

export function formatMoney(value: number) {
  return value.toFixed(2);
}
