import PDFDocument from 'pdfkit';
import type { TenantAuditTrailExportDocument } from './tenant-audit-trail.types';

const COLUMNS = [
  { key: 'createdAt', label: 'Date', width: 88 },
  { key: 'module', label: 'Addon', width: 62 },
  { key: 'action', label: 'Action', width: 72 },
  { key: 'summary', label: 'Summary', width: 170 },
  { key: 'entityLabel', label: 'Entity', width: 72 },
  { key: 'actorName', label: 'Actor', width: 72 },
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

export function buildTenantAuditTrailPdf(
  input: TenantAuditTrailExportDocument,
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
      .text('AUDIT TRAIL REPORT', left, y);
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

    for (const [index, row] of input.rows.entries()) {
      if (y > doc.page.height - doc.page.margins.bottom - rowHeight) {
        doc.addPage();
        y = doc.page.margins.top;
      }

      if (index % 2 === 1) {
        doc.rect(left, y, pageWidth, rowHeight).fill('#f8fafc');
        doc.fillColor('#0f172a');
      }

      const values = [
        formatRowDate(row.createdAt),
        row.module,
        row.action,
        row.summary,
        row.entityLabel ?? '—',
        row.actorName ?? row.actorEmail ?? '—',
      ];

      columnX = left + 6;
      for (const [columnIndex, column] of COLUMNS.entries()) {
        doc.text(values[columnIndex], columnX, y + 5, {
          width: column.width - 8,
          lineBreak: false,
        });
        columnX += column.width;
      }

      y += rowHeight;
    }

    doc.end();
  });
}
