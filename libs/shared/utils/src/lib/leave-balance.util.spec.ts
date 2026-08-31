import {
  assertSufficientLeaveBalance,
  calculateLeaveBalance,
  calculateAllocatedLeaveDays,
  isLeaveTypeApplicableToEmployee,
  type EmployeeLeaveProfile,
  type LeaveTypePolicy,
  type LeaveUsageRecord,
} from './leave-balance.util';

describe('leave-balance.util', () => {
  const hireMidYear = new Date(Date.UTC(2026, 5, 1));

  const annualAccruable: LeaveTypePolicy = {
    name: 'Annual leave',
    defaultDays: 21,
    isAccruable: true,
    genderApplicability: 'both',
    accrualFrequency: 'monthly',
    accrualDays: 1.75,
  };

  const sickFixed: LeaveTypePolicy = {
    name: 'Sick leave',
    defaultDays: 10,
    isAccruable: false,
    genderApplicability: 'both',
    accrualFrequency: null,
    accrualDays: null,
  };

  it('filters leave types by gender', () => {
    expect(
      isLeaveTypeApplicableToEmployee(
        { genderApplicability: 'female' },
        'female',
      ),
    ).toBe(true);
    expect(
      isLeaveTypeApplicableToEmployee(
        { genderApplicability: 'female' },
        'male',
      ),
    ).toBe(false);
  });

  it('accrues monthly leave up to the annual cap', () => {
    const allocated = calculateAllocatedLeaveDays(
      annualAccruable,
      { gender: 'male', hireDate: new Date(Date.UTC(2026, 0, 1)) },
      new Date(Date.UTC(2026, 2, 15)),
    );
    expect(allocated).toBe(5.3);
  });

  it('pro-rates non-accruable leave for mid-year hires', () => {
    const allocated = calculateAllocatedLeaveDays(
      sickFixed,
      { gender: 'female', hireDate: hireMidYear },
      new Date(Date.UTC(2026, 11, 31)),
    );
    expect(allocated).toBe(5.8);
  });

  it('reserves pending and approved days against balance', () => {
    const applications: LeaveUsageRecord[] = [
      { leaveType: 'Annual leave', days: 3, status: 'approved' },
      { leaveType: 'Annual leave', days: 2, status: 'pending' },
    ];

    const balance = calculateLeaveBalance(
      annualAccruable,
      { gender: 'male', hireDate: new Date(Date.UTC(2026, 0, 1)) },
      applications,
      new Date(Date.UTC(2026, 11, 31)),
    );

    expect(balance.usedDays).toBe(3);
    expect(balance.pendingDays).toBe(2);
    expect(balance.remainingDays).toBe(16);
  });

  it('throws when requested days exceed available balance', () => {
    expect(() =>
      assertSufficientLeaveBalance(
        sickFixed,
        { gender: 'male', hireDate: new Date(Date.UTC(2026, 0, 1)) },
        [{ leaveType: 'Sick leave', days: 8, status: 'approved' }],
        5,
      ),
    ).toThrow(/Insufficient Sick leave balance/);
  });
});
