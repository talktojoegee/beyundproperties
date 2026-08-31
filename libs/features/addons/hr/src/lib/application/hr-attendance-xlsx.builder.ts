import ExcelJS from 'exceljs';
import type { HrAttendanceExportDocument } from './hr-attendance-export.types';

const BRAND = 'FFD21010';
const INK = 'FF18181B';
const MUTED = 'FF71717A';
const HEADER_FILL = 'FFFAFAFA';
const WHITE = 'FFFFFFFF';

function formatGeneratedAt(date: Date) {
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function styleHeader(row: ExcelJS.Row, columns: number) {
  row.height = 22;
  row.font = { name: 'Calibri', size: 10, bold: true, color: { argb: WHITE } };
  row.alignment = { vertical: 'middle' };
  for (let index = 1; index <= columns; index += 1) {
    const cell = row.getCell(index);
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: BRAND },
    };
    cell.border = {
      bottom: { style: 'thin', color: { argb: BRAND } },
    };
  }
}

export async function buildHrAttendanceXlsx(
  input: HrAttendanceExportDocument,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = input.tenantName;
  workbook.company = input.tenantName;
  workbook.created = input.generatedAt;
  workbook.modified = input.generatedAt;

  const sheet = workbook.addWorksheet('Attendance', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  sheet.columns = [
    { key: 'employeeName', width: 24 },
    { key: 'departmentName', width: 18 },
    { key: 'workDate', width: 14 },
    { key: 'clockIn', width: 12 },
    { key: 'clockOut', width: 12 },
    { key: 'workedDuration', width: 12 },
    { key: 'status', width: 12 },
    { key: 'clockInIp', width: 18 },
    { key: 'clockOutIp', width: 18 },
  ];

  sheet.mergeCells('A1:I1');
  sheet.getCell('A1').value = input.tenantName.toUpperCase();
  sheet.getCell('A1').font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: BRAND },
  };

  sheet.mergeCells('A2:I2');
  sheet.getCell('A2').value = 'Attendance Report';
  sheet.getCell('A2').font = {
    name: 'Calibri',
    size: 16,
    bold: true,
    color: { argb: INK },
  };

  sheet.mergeCells('A3:I3');
  sheet.getCell('A3').value =
    `Generated ${formatGeneratedAt(input.generatedAt)} · ${input.filterLabel}`;
  sheet.getCell('A3').font = {
    name: 'Calibri',
    size: 10,
    color: { argb: MUTED },
  };

  const headerRow = sheet.getRow(5);
  headerRow.values = [
    'Employee',
    'Department',
    'Work date',
    'Clock in',
    'Clock out',
    'Worked',
    'Status',
    'Clock-in IP',
    'Clock-out IP',
  ];
  styleHeader(headerRow, 9);

  for (const [index, row] of input.rows.entries()) {
    const added = sheet.addRow([
      row.employeeName,
      row.departmentName ?? '',
      row.workDate,
      row.clockIn,
      row.clockOut,
      row.workedDuration,
      row.status,
      row.clockInIp,
      row.clockOutIp,
    ]);
    added.font = { name: 'Calibri', size: 10, color: { argb: INK } };
    if (index % 2 === 0) {
      added.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: HEADER_FILL },
        };
      });
    }
  }

  sheet.autoFilter = {
    from: { row: 5, column: 1 },
    to: { row: 5, column: 9 },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
