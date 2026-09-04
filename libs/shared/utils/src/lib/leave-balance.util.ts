export type LeaveGenderApplicability = 'both' | 'male' | 'female';
export type LeaveAccrualFrequency = 'weekly' | 'monthly' | 'annual';

export interface LeaveTypePolicy {
  name: string;
  defaultDays: number;
  isAccruable: boolean;
  genderApplicability: LeaveGenderApplicability;
  accrualFrequency: LeaveAccrualFrequency | null;
  accrualDays: number | null;
}

export interface EmployeeLeaveProfile {
  gender: string | null;
  hireDate: Date | null;
}

export interface LeaveUsageRecord {
  leaveType: string;
  days: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
}

export interface LeaveBalanceBreakdown {
  leaveType: string;
  allocatedDays: number;
  usedDays: number;
  pendingDays: number;
  remainingDays: number;
  isAccruable: boolean;
  genderApplicability: LeaveGenderApplicability;
}

function roundLeaveDays(value: number) {
  return Math.round(value * 10) / 10;
}

function startOfUtcDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

function startOfLeaveYear(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
}

function endOfLeaveYear(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), 11, 31));
}

function monthsBetweenInclusive(from: Date, to: Date) {
  if (to < from) {
    return 0;
  }

  let count = 0;
  let cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), 1));

  while (cursor <= end) {
    if (cursor >= from) {
      count += 1;
    }
    cursor = new Date(
      Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
    );
  }

  return count;
}

function countAccrualPeriods(
  frequency: LeaveAccrualFrequency,
  from: Date,
  to: Date,
) {
  if (to < from) {
    return 0;
  }

  switch (frequency) {
    case 'weekly':
      return Math.floor(
        (startOfUtcDay(to).getTime() - startOfUtcDay(from).getTime()) /
          (7 * 24 * 60 * 60 * 1000),
      );
    case 'monthly':
      return monthsBetweenInclusive(from, to);
    case 'annual': {
      if (to < from) {
        return 0;
      }
      return to.getUTCFullYear() - from.getUTCFullYear() + 1;
    }
    default:
      return 0;
  }
}

export function isLeaveTypeApplicableToEmployee(
  policy: Pick<LeaveTypePolicy, 'genderApplicability'>,
  employeeGender: string | null | undefined,
) {
  if (policy.genderApplicability === 'both') {
    return true;
  }

  if (!employeeGender) {
    return false;
  }

  return employeeGender.toLowerCase() === policy.genderApplicability;
}

export function requiresLeaveBalanceCheck(policy: LeaveTypePolicy) {
  return policy.defaultDays > 0 || policy.isAccruable;
}

export function calculateAllocatedLeaveDays(
  policy: LeaveTypePolicy,
  employee: EmployeeLeaveProfile,
  asOf: Date = new Date(),
): number {
  if (!requiresLeaveBalanceCheck(policy)) {
    return 0;
  }

  const yearStart = startOfLeaveYear(asOf);
  const yearEnd = endOfLeaveYear(asOf);
  const hireDate = employee.hireDate
    ? startOfUtcDay(employee.hireDate)
    : yearStart;
  const eligibilityStart = hireDate > yearStart ? hireDate : yearStart;

  if (eligibilityStart > asOf) {
    return 0;
  }

  if (policy.isAccruable) {
    if (!policy.accrualFrequency || policy.accrualDays == null) {
      return 0;
    }

    const periods = countAccrualPeriods(
      policy.accrualFrequency,
      eligibilityStart,
      asOf,
    );
    const accrued = periods * policy.accrualDays;
    const cap = policy.defaultDays > 0 ? policy.defaultDays : accrued;
    return roundLeaveDays(Math.min(accrued, cap));
  }

  if (hireDate <= yearStart) {
    return roundLeaveDays(policy.defaultDays);
  }

  const monthsEmployed = monthsBetweenInclusive(hireDate, yearEnd);
  const proRated = (policy.defaultDays * monthsEmployed) / 12;
  return roundLeaveDays(Math.min(proRated, policy.defaultDays));
}

export function calculateLeaveBalance(
  policy: LeaveTypePolicy,
  employee: EmployeeLeaveProfile,
  applications: LeaveUsageRecord[],
  asOf: Date = new Date(),
): LeaveBalanceBreakdown {
  const allocatedDays = calculateAllocatedLeaveDays(policy, employee, asOf);
  const relevant = applications.filter(
    (application) => application.leaveType === policy.name,
  );

  const usedDays = roundLeaveDays(
    relevant
      .filter((application) => application.status === 'approved')
      .reduce((total, application) => total + application.days, 0),
  );

  const pendingDays = roundLeaveDays(
    relevant
      .filter((application) => application.status === 'pending')
      .reduce((total, application) => total + application.days, 0),
  );

  const remainingDays = roundLeaveDays(
    Math.max(allocatedDays - usedDays - pendingDays, 0),
  );

  return {
    leaveType: policy.name,
    allocatedDays,
    usedDays,
    pendingDays,
    remainingDays,
    isAccruable: policy.isAccruable,
    genderApplicability: policy.genderApplicability,
  };
}

export function assertSufficientLeaveBalance(
  policy: LeaveTypePolicy,
  employee: EmployeeLeaveProfile,
  applications: LeaveUsageRecord[],
  requestedDays: number,
  excludeApplicationId?: string,
) {
  if (!requiresLeaveBalanceCheck(policy)) {
    return;
  }

  const filteredApplications = excludeApplicationId
    ? applications.filter(
        (application) =>
          (application as LeaveUsageRecord & { id?: string }).id !==
          excludeApplicationId,
      )
    : applications;

  const balance = calculateLeaveBalance(policy, employee, filteredApplications);

  const available = roundLeaveDays(
    balance.allocatedDays - balance.usedDays - balance.pendingDays,
  );

  if (requestedDays > available) {
    throw new Error(
      `Insufficient ${policy.name} balance. Available: ${available} day(s), requested: ${requestedDays} day(s).`,
    );
  }
}
