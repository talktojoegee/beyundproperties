export interface HrAttendanceExportRow {
  employeeName: string;
  departmentName: string | null;
  workDate: string;
  clockIn: string;
  clockOut: string;
  workedDuration: string;
  status: string;
  clockInIp: string;
  clockOutIp: string;
}

export interface HrAttendanceExportDocument {
  tenantName: string;
  generatedAt: Date;
  filterLabel: string;
  rows: HrAttendanceExportRow[];
}
