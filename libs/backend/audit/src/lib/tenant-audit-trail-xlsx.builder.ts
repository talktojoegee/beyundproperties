import ExcelJS from 'exceljs';
import type { TenantAuditTrailExportDocument } from './tenant-audit-trail.types';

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

function formatRowDate(value: string) {
  return new Date(value).toLocaleString('en-GB', {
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

export async function buildTenantAuditTrailXlsx(
  input: TenantAuditTrailExportDocument,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = input.tenantName;
  workbook.company = input.tenantName;
  workbook.created = input.generatedAt;
  workbook.modified = input.generatedAt;

  const sheet = workbook.addWorksheet('Audit Trail', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  sheet.columns = [
    { key: 'createdAt', width: 22 },
    { key: 'module', width: 16 },
    { key: 'action', width: 18 },
    { key: 'summary', width: 48 },
    { key: 'entityLabel', width: 22 },
    { key: 'actorName', width: 20 },
    { key: 'actorEmail', width: 28 },
  ];

  sheet.mergeCells('A1:G1');
  sheet.getCell('A1').value = input.tenantName.toUpperCase();
  sheet.getCell('A1').font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: BRAND },
  };

  sheet.mergeCells('A2:G2');
  sheet.getCell('A2').value = 'Audit Trail Report';
  sheet.getCell('A2').font = {
    name: 'Calibri',
    size: 16,
    bold: true,
    color: { argb: INK },
  };

  sheet.mergeCells('A3:G3');
  sheet.getCell('A3').value =
    `Generated: ${formatGeneratedAt(input.generatedAt)}`;
  sheet.getCell('A3').font = {
    name: 'Calibri',
    size: 10,
    color: { argb: MUTED },
  };

  sheet.mergeCells('A4:G4');
  sheet.getCell('A4').value = `Filters: ${input.filterLabel}`;
  sheet.getCell('A4').font = {
    name: 'Calibri',
    size: 10,
    color: { argb: MUTED },
  };

  const headerRow = sheet.getRow(5);
  headerRow.values = [
    'Date',
    'Addon',
    'Action',
    'Summary',
    'Entity',
    'Actor',
    'Actor email',
  ];
  styleHeader(headerRow, 7);

  for (const row of input.rows) {
    const dataRow = sheet.addRow({
      createdAt: formatRowDate(row.createdAt),
      module: row.module,
      action: row.action,
      summary: row.summary,
      entityLabel: row.entityLabel ?? '—',
      actorName: row.actorName ?? '—',
      actorEmail: row.actorEmail ?? '—',
    });
    dataRow.font = { name: 'Calibri', size: 10, color: { argb: INK } };
    dataRow.alignment = { vertical: 'top', wrapText: true };
    if (dataRow.number % 2 === 0) {
      dataRow.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: HEADER_FILL },
        };
      });
    }
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
