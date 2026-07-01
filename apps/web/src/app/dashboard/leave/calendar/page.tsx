'use client';

import { useLeaveCalendar } from '@saas/hooks';
import {
  Badge,
  Button,
  Card,
  CardBody,
  EmptyRow,
  SerialTd,
  SerialTh,
  Table,
  Td,
  Th,
  formatDisplayDate,
} from '@saas/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { LeaveAddonGate } from '../../../../components/leave/leave-addon-gate';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function LeaveCalendarPage() {
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const { data: items, isLoading } = useLeaveCalendar({ month, year }, true);

  const monthLabel = useMemo(
    () => `${MONTH_NAMES[month - 1]} ${year}`,
    [month, year],
  );

  function shiftMonth(delta: number) {
    const date = new Date(year, month - 1 + delta, 1);
    setMonth(date.getMonth() + 1);
    setYear(date.getFullYear());
  }

  return (
    <LeaveAddonGate
      title="Leave calendar"
      description="Monthly view of pending and approved leave"
    >
      <Card>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              {monthLabel}
            </h3>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <Table>
            <thead>
              <tr>
                <SerialTh />
                <Th>Employee</Th>
                <Th>Leave type</Th>
                <Th>Start</Th>
                <Th>End</Th>
                <Th>Days</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <EmptyRow colSpan={7} message="Loading calendar…" />
              ) : (items ?? []).length === 0 ? (
                <EmptyRow
                  colSpan={7}
                  message="No leave scheduled for this month"
                />
              ) : (
                (items ?? []).map((item, index) => (
                  <tr key={item.id}>
                    <SerialTd index={index} page={1} />
                    <Td className="font-medium">{item.employeeName}</Td>
                    <Td>{item.leaveType}</Td>
                    <Td>{formatDisplayDate(item.startDate)}</Td>
                    <Td>{formatDisplayDate(item.endDate)}</Td>
                    <Td>{item.days}</Td>
                    <Td>
                      <Badge
                        tone={item.status === 'approved' ? 'emerald' : 'amber'}
                      >
                        {item.status}
                      </Badge>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </CardBody>
      </Card>
    </LeaveAddonGate>
  );
}
