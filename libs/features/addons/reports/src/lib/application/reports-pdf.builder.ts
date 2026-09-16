import PDFDocument from 'pdfkit';

export type TenantReportColumn = {
  key: string;
  header: string;
  width?: number;
};

export type TenantReportTable = {
  title: string;
  columns: TenantReportColumn[];
  rows: Array<Record<string, string | number>>;
};

export type TenantReportDocument = {
  title: string;
  subtitle: string;
  tenantName: string;
  generatedAt: Date;
  generatedBy: string;
  windowLabel: string;
  kpis: Array<{ label: string; value: string }>;
  notes?: string[];
  tables: TenantReportTable[];
};

const BRAND = '#2563eb';
const INK = '#0f172a';
const MUTED = '#64748b';
const RULE = '#e2e8f0';
const ROW_CAP = 100;

export function buildTenantReportPdf(
  doc: TenantReportDocument,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const pdf = new PDFDocument({
      size: 'A4',
      margin: 42,
      bufferPages: true,
      info: {
        Title: doc.title,
        Author: doc.tenantName,
        Subject: doc.subtitle,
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
    y += 8;

    pdf.font('Helvetica').fontSize(9).fillColor(MUTED);
    pdf.text(doc.tenantName.toUpperCase(), left, y, { characterSpacing: 1 });
    pdf.text('WORKSPACE REPORT', left, y, { width, align: 'right' });
    y += 18;

    pdf
      .font('Helvetica-Bold')
      .fontSize(20)
      .fillColor(INK)
      .text(doc.title, left, y);
    y = pdf.y + 4;
    pdf
      .font('Helvetica')
      .fontSize(10)
      .fillColor(MUTED)
      .text(doc.subtitle, left, y, {
        width,
      });
    y = pdf.y + 8;
    pdf
      .font('Helvetica')
      .fontSize(8)
      .fillColor(MUTED)
      .text(
        `${doc.windowLabel}  ·  Generated ${doc.generatedAt.toLocaleString('en-GB')}  ·  Prepared by ${doc.generatedBy}`,
        left,
        y,
        { width },
      );
    y = pdf.y + 14;

    if (doc.kpis.length > 0) {
      const cols = Math.min(4, doc.kpis.length);
      const gap = 10;
      const cardW = (width - gap * (cols - 1)) / cols;
      let x = left;
      doc.kpis.slice(0, 8).forEach((kpi, index) => {
        if (index > 0 && index % cols === 0) {
          y += 52;
          x = left;
        }
        pdf.roundedRect(x, y, cardW, 44, 6).fill('#f8fafc');
        pdf
          .font('Helvetica')
          .fontSize(7)
          .fillColor(MUTED)
          .text(kpi.label.toUpperCase(), x + 10, y + 8, { width: cardW - 20 });
        pdf
          .font('Helvetica-Bold')
          .fontSize(14)
          .fillColor(INK)
          .text(kpi.value, x + 10, y + 22, { width: cardW - 20 });
        x += cardW + gap;
      });
      y += 60;
    }

    if (doc.notes?.length) {
      pdf
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(INK)
        .text('Insights', left, y);
      y = pdf.y + 4;
      pdf.font('Helvetica').fontSize(8).fillColor(MUTED);
      for (const note of doc.notes) {
        pdf.text(`•  ${note}`, left, y, { width });
        y = pdf.y + 2;
      }
      y += 10;
    }

    for (const table of doc.tables) {
      if (y > pdf.page.height - 120) {
        pdf.addPage();
        y = pdf.page.margins.top;
      }
      pdf
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor(INK)
        .text(table.title, left, y);
      y = pdf.y + 8;

      const rows = table.rows.slice(0, ROW_CAP);
      const colW = width / Math.max(table.columns.length, 1);
      pdf.rect(left, y, width, 18).fill('#f1f5f9');
      table.columns.forEach((col, i) => {
        pdf
          .font('Helvetica-Bold')
          .fontSize(7)
          .fillColor(MUTED)
          .text(col.header, left + i * colW + 4, y + 5, {
            width: colW - 8,
          });
      });
      y += 18;

      for (const row of rows) {
        if (y > pdf.page.height - 60) {
          pdf.addPage();
          y = pdf.page.margins.top;
        }
        table.columns.forEach((col, i) => {
          pdf
            .font('Helvetica')
            .fontSize(8)
            .fillColor(INK)
            .text(String(row[col.key] ?? '—'), left + i * colW + 4, y + 3, {
              width: colW - 8,
            });
        });
        y += 16;
        pdf
          .moveTo(left, y)
          .lineTo(right, y)
          .strokeColor(RULE)
          .lineWidth(0.4)
          .stroke();
      }

      if (table.rows.length > ROW_CAP) {
        y += 6;
        pdf
          .font('Helvetica')
          .fontSize(7)
          .fillColor(MUTED)
          .text(
            `Showing first ${ROW_CAP} of ${table.rows.length} rows`,
            left,
            y,
          );
        y += 12;
      }
      y += 14;
    }

    const range = pdf.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
      pdf.switchToPage(range.start + i);
      const footerY = pdf.page.height - 28;
      pdf
        .font('Helvetica')
        .fontSize(7)
        .fillColor(MUTED)
        .text(
          `${doc.tenantName} · Confidential  ·  Page ${i + 1} of ${range.count}`,
          left,
          footerY,
          { width, align: 'center' },
        );
    }

    pdf.end();
  });
}
