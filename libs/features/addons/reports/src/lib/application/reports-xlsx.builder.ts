import ExcelJS from 'exceljs';
import type { TenantReportDocument } from './reports-pdf.builder';

export async function buildTenantReportXlsx(
  doc: TenantReportDocument,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = doc.tenantName;
  workbook.created = doc.generatedAt;

  const summary = workbook.addWorksheet('Executive Summary');
  summary.addRow([doc.title]);
  summary.getRow(1).font = { bold: true, size: 16 };
  summary.addRow([doc.subtitle]);
  summary.addRow([doc.windowLabel]);
  summary.addRow([
    `Generated ${doc.generatedAt.toISOString()} by ${doc.generatedBy}`,
  ]);
  summary.addRow([]);
  summary.addRow(['KPI', 'Value']);
  summary.getRow(6).font = { bold: true };
  for (const kpi of doc.kpis) {
    summary.addRow([kpi.label, kpi.value]);
  }
  if (doc.notes?.length) {
    summary.addRow([]);
    summary.addRow(['Insights']);
    summary.getRow(summary.rowCount).font = { bold: true };
    for (const note of doc.notes) {
      summary.addRow([note]);
    }
  }
  summary.getColumn(1).width = 36;
  summary.getColumn(2).width = 24;

  for (const table of doc.tables) {
    const sheetName = table.title.slice(0, 28) || 'Sheet';
    const sheet = workbook.addWorksheet(sheetName);
    sheet.addRow(table.columns.map((col) => col.header));
    sheet.getRow(1).font = { bold: true };
    for (const row of table.rows.slice(0, 10_000)) {
      sheet.addRow(table.columns.map((col) => row[col.key] ?? ''));
    }
    table.columns.forEach((col, index) => {
      sheet.getColumn(index + 1).width = Math.max(col.header.length + 4, 14);
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
