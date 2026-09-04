import PDFDocument from 'pdfkit';
import type { HrAttendanceExportDocument } from './hr-attendance-export.types';

const COLUMNS = [
  { key: 'employeeName', label: 'Employee', width: 95 },
  { key: 'departmentName', label: 'Department', width: 72 },
  { key: 'workDate', label: 'Work date', width: 58 },
  { key: 'clockIn', label: 'Clock in', width: 52 },
  { key: 'clockOut', label: 'Clock out', width: 52 },
  { key: 'workedDuration', label: 'Worked', width: 48 },
  { key: 'status', label: 'Status', width: 44 },
  { key: 'clockInIp', label: 'Clock-in IP', width: 72 },
] as const;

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

export function buildHrAttendancePdf(
  input: HrAttendanceExportDocument,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 36,
      size: 'A4',
      layout: 'landscape',
    });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = doc.page.margins.left;
    const pageWidth =
      doc.page.width - doc.page.margins.left - doc.page.margins.right;
    let y = doc.page.margins.top;

    doc.fontSize(10).fillColor('#64748b').text(input.tenantName, left, y);
    y += 14;

    doc
      .fontSize(18)
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .text('ATTENDANCE REPORT', left, y);
    y += 22;

    doc
      .fontSize(9)
      .fillColor('#475569')
      .font('Helvetica')
      .text(`Generated: ${formatGeneratedAt(input.generatedAt)}`, left, y);
    y += 14;
    doc.text(`Filters: ${input.filterLabel}`, left, y, { width: pageWidth });
    y += 18;

    const tableTop = y;
    const rowHeight = 18;
    const headerHeight = 20;

    doc.rect(left, tableTop, pageWidth, headerHeight).fill('#18181b');

    let columnX = left + 6;
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#ffffff');

    for (const column of COLUMNS) {
      doc.text(column.label, columnX, tableTop + 6, {
        width: column.width - 8,
        lineBreak: false,
      });
      columnX += column.width;
    }

    y = tableTop + headerHeight;
    doc.font('Helvetica').fontSize(8).fillColor('#0f172a');

    if (input.rows.length === 0) {
      doc.rect(left, y, pageWidth, rowHeight).fill('#f8fafc');
      doc
        .fillColor('#64748b')
        .text(
          'No attendance records match the selected filters.',
          left + 6,
          y + 5,
        );
    } else {
      for (const [index, row] of input.rows.entries()) {
        const values = [
          row.employeeName,
          row.departmentName ?? '—',
          row.workDate,
          row.clockIn,
          row.clockOut,
          row.workedDuration,
          row.status,
          row.clockInIp,
        ];

        if (y + rowHeight > doc.page.height - doc.page.margins.bottom) {
          doc.addPage({ layout: 'landscape', margin: 36 });
          y = doc.page.margins.top;
        }

        if (index % 2 === 0) {
          doc.rect(left, y, pageWidth, rowHeight).fill('#f8fafc');
          doc.fillColor('#0f172a');
        }

        columnX = left + 6;
        for (const [columnIndex, column] of COLUMNS.entries()) {
          doc.text(String(values[columnIndex] ?? '—'), columnX, y + 5, {
            width: column.width - 8,
            lineBreak: false,
          });
          columnX += column.width;
        }

        y += rowHeight;
      }
    }

    doc
      .fontSize(8)
      .fillColor('#94a3b8')
      .text(
        `${input.rows.length} record${input.rows.length === 1 ? '' : 's'} exported`,
        left,
        doc.page.height - doc.page.margins.bottom + 8,
        { width: pageWidth, align: 'right' },
      );

    doc.end();
  });
}
