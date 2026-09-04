import PDFDocument from 'pdfkit';
import {
  ReportDocument,
  ReportTable,
  formatLagosDateTime,
} from './platform-report.document';

const BRAND = '#d21010';
const INK = '#18181b';
const MUTED = '#71717a';
const RULE = '#e4e4e7';
const HEADER_FILL = '#fafafa';
const PDF_ROW_CAP = 80;

export function buildPlatformReportPdf(doc: ReportDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({
      size: 'A4',
      layout: doc.tables.some((table) => table.columns.length > 6)
        ? 'landscape'
        : 'portrait',
      margin: 42,
      bufferPages: true,
      info: {
        Title: doc.title,
        Author: doc.platformName,
        Subject: doc.subtitle,
        Creator: `${doc.platformName} Control Centre`,
      },
    });
    const chunks: Buffer[] = [];
    pdf.on('data', (chunk: Buffer) => chunks.push(chunk));
    pdf.on('end', () => resolve(Buffer.concat(chunks)));
    pdf.on('error', reject);

    const left = pdf.page.margins.left;
    const right = pdf.page.width - pdf.page.margins.right;
    const width = right - left;
    let y = pdf.page.margins.top;

    pdf.rect(0, 0, pdf.page.width, 8).fill(BRAND);
    y += 6;

    pdf.font('Helvetica').fontSize(9).fillColor(MUTED);
    pdf.text(doc.platformName.toUpperCase(), left, y, {
      characterSpacing: 1.2,
    });
    pdf
      .font('Helvetica')
      .fontSize(9)
      .fillColor(MUTED)
      .text('CONTROL CENTRE REPORT', left, y, { width, align: 'right' });
    y += 18;

    pdf
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor(INK)
      .text(doc.title, left, y);
    y = pdf.y + 6;
    pdf
      .font('Helvetica')
      .fontSize(10)
      .fillColor(MUTED)
      .text(doc.subtitle, left, y, {
        width,
      });
    y = pdf.y + 10;

    pdf.font('Helvetica').fontSize(8).fillColor(MUTED);
    pdf.text(
      `Generated ${formatLagosDateTime(doc.generatedAt)} (${doc.timezone})  ·  ${doc.windowLabel}${doc.dateRange ? ` (${doc.dateRange})` : ''}  ·  Prepared by ${doc.generatedBy}`,
      left,
      y,
      { width },
    );
    y = pdf.y + 14;

    if (doc.kpis.length > 0) {
      y = drawKpis(pdf, doc.kpis, left, y, width);
      y += 16;
    }

    if (doc.notes && doc.notes.length > 0) {
      pdf
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(INK)
        .text('Notes', left, y);
      y = pdf.y + 4;
      pdf.font('Helvetica').fontSize(8).fillColor(MUTED);
      for (const note of doc.notes) {
        pdf.text(`•  ${note}`, left, y, { width });
        y = pdf.y + 2;
      }
      y += 10;
    }

    for (const table of doc.tables) {
      y = ensureSpace(pdf, y, 72);
      pdf
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor(INK)
        .text(table.title, left, y);
      y = pdf.y + 8;
      y = drawTable(pdf, table, left, y, width);
      y += 16;
    }

    const range = pdf.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
      pdf.switchToPage(range.start + i);
      const footerY = pdf.page.height - 28;
      pdf
        .moveTo(left, footerY - 8)
        .lineTo(right, footerY - 8)
        .strokeColor(RULE)
        .lineWidth(0.6)
        .stroke();
      pdf.font('Helvetica').fontSize(7).fillColor(MUTED);
      pdf.text(
        `${doc.confidential === false ? '' : 'Confidential  ·  '}${doc.platformName} Control Centre`,
        left,
        footerY,
      );
      pdf.text(`Page ${i + 1} of ${range.count}`, left, footerY, {
        width,
        align: 'right',
      });
    }

    pdf.end();
  });
}

function drawKpis(
  pdf: InstanceType<typeof PDFDocument>,
  kpis: Array<{ label: string; value: string }>,
  left: number,
  y: number,
  width: number,
) {
  const cols = Math.min(4, kpis.length);
  const gap = 8;
  const boxW = (width - gap * (cols - 1)) / cols;
  const boxH = 48;
  let x = left;
  let rowY = y;
  kpis.forEach((kpi, index) => {
    if (index > 0 && index % cols === 0) {
      rowY += boxH + gap;
      x = left;
    }
    pdf
      .roundedRect(x, rowY, boxW, boxH, 4)
      .lineWidth(0.8)
      .strokeColor(RULE)
      .stroke();
    pdf.rect(x, rowY, 3, boxH).fill(BRAND);
    pdf
      .font('Helvetica')
      .fontSize(7)
      .fillColor(MUTED)
      .text(kpi.label.toUpperCase(), x + 12, rowY + 8, { width: boxW - 20 });
    pdf
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor(INK)
      .text(kpi.value, x + 12, rowY + 22, { width: boxW - 20 });
    x += boxW + gap;
  });
  return rowY + boxH;
}

function drawTable(
  pdf: InstanceType<typeof PDFDocument>,
  table: ReportTable,
  left: number,
  y: number,
  width: number,
) {
  const columns = table.columns;
  const totalWeight = columns.reduce((sum, col) => sum + (col.width ?? 1), 0);
  const widths = columns.map((col) => ((col.width ?? 1) / totalWeight) * width);
  const rows = table.rows.slice(0, PDF_ROW_CAP);
  const rowH = 16;

  y = drawHeader(pdf, columns, widths, left, y);
  rows.forEach((row, index) => {
    y = ensureSpace(pdf, y, rowH + 8);
    if (index % 2 === 0) {
      pdf.rect(left, y, width, rowH).fill(HEADER_FILL);
    }
    let x = left;
    columns.forEach((col, colIndex) => {
      const raw = row[col.key];
      const text = raw == null ? '—' : String(raw);
      pdf
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor(INK)
        .text(text, x + 4, y + 4, {
          width: widths[colIndex] - 8,
          height: rowH - 4,
          ellipsis: true,
          align: col.align ?? 'left',
        });
      x += widths[colIndex];
    });
    y += rowH;
  });

  pdf
    .moveTo(left, y)
    .lineTo(left + width, y)
    .strokeColor(RULE)
    .lineWidth(0.5)
    .stroke();
  y += 6;
  pdf.font('Helvetica').fontSize(7).fillColor(MUTED);
  if (table.rows.length > PDF_ROW_CAP) {
    pdf.text(
      `Showing first ${PDF_ROW_CAP} of ${table.rows.length} rows. Export Excel for the full extract.`,
      left,
      y,
      { width },
    );
    y = pdf.y + 2;
  } else if (table.truncated) {
    pdf.text(
      `Showing ${table.rows.length} of ${table.truncated} rows. Export Excel for the full extract.`,
      left,
      y,
      { width },
    );
    y = pdf.y + 2;
  } else {
    pdf.text(
      `${table.rows.length} row${table.rows.length === 1 ? '' : 's'}`,
      left,
      y,
    );
    y = pdf.y + 2;
  }
  return y;
}

function drawHeader(
  pdf: InstanceType<typeof PDFDocument>,
  columns: ReportTable['columns'],
  widths: number[],
  left: number,
  y: number,
) {
  y = ensureSpace(pdf, y, 22);
  const width = widths.reduce((sum, value) => sum + value, 0);
  pdf.rect(left, y, width, 18).fill(BRAND);
  let x = left;
  columns.forEach((col, index) => {
    pdf
      .font('Helvetica-Bold')
      .fontSize(7)
      .fillColor('#ffffff')
      .text(col.header.toUpperCase(), x + 4, y + 5, {
        width: widths[index] - 8,
        align: col.align ?? 'left',
      });
    x += widths[index];
  });
  return y + 18;
}

function ensureSpace(
  pdf: InstanceType<typeof PDFDocument>,
  y: number,
  needed: number,
) {
  const bottom = pdf.page.height - pdf.page.margins.bottom - 24;
  if (y + needed <= bottom) {
    return y;
  }
  pdf.addPage();
  pdf.rect(0, 0, pdf.page.width, 8).fill(BRAND);
  return pdf.page.margins.top + 10;
}
