import PDFDocument from 'pdfkit';

export interface PayslipPdfInput {
  tenantName: string;
  employeeName: string;
  employeeNumber: string | null;
  departmentName: string | null;
  jobTitle: string | null;
  periodStart: Date;
  periodEnd: Date;
  payDate: Date;
  status: string;
  reference: string | null;
  currency: string;
  grossAmount: number;
  netAmount: number;
  taxableIncome: number;
  payeAmount: number;
  pensionEmployee: number;
  pensionEmployer: number;
  nhfAmount: number;
  nhisAmount: number;
  rentRelief: number;
  bankName: string | null;
  accountName: string | null;
  accountNumber: string | null;
}

function formatMoney(amount: number, currency: string) {
  if (!Number.isFinite(amount)) {
    return '0.00';
  }

  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

function formatPdfDate(date: Date) {
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function formatStatus(status: string) {
  return status.replace(/_/g, ' ');
}

function drawSummaryRow(
  doc: InstanceType<typeof PDFDocument>,
  label: string,
  value: string,
  x: number,
  y: number,
  width: number,
  bold = false,
) {
  doc
    .font(bold ? 'Helvetica-Bold' : 'Helvetica')
    .fontSize(9)
    .fillColor('#334155');
  doc.text(label, x, y);
  doc.text(value, x + 110, y, {
    width: width - 110,
    align: 'right',
  });
}

export function buildPayslipPdf(input: PayslipPdfInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth =
      doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const left = doc.page.margins.left;
    let y = doc.page.margins.top;

    const totalDeductions =
      input.payeAmount +
      input.pensionEmployee +
      input.nhfAmount +
      input.nhisAmount;

    doc.fontSize(10).fillColor('#64748b').text(input.tenantName, left, y);
    y += 16;

    doc
      .fontSize(22)
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .text('PAYSLIP', left, y);
    doc
      .fontSize(10)
      .fillColor('#334155')
      .font('Helvetica')
      .text(formatPdfDate(input.payDate), left + pageWidth - 100, y, {
        width: 100,
        align: 'right',
      });
    y += 28;

    const employeeX = left;
    const periodX = left + pageWidth / 2;

    doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a');
    doc.text('Employee', employeeX, y);
    doc.text('Pay period', periodX, y);
    y += 14;

    doc.font('Helvetica').fontSize(9).fillColor('#334155');
    let employeeY = y;
    doc.text(input.employeeName, employeeX, employeeY);
    employeeY += 12;

    if (input.employeeNumber) {
      doc.text(`ID: ${input.employeeNumber}`, employeeX, employeeY);
      employeeY += 12;
    }
    if (input.jobTitle) {
      doc.text(input.jobTitle, employeeX, employeeY);
      employeeY += 12;
    }
    if (input.departmentName) {
      doc.text(input.departmentName, employeeX, employeeY);
      employeeY += 12;
    }

    doc.text(
      `${formatPdfDate(input.periodStart)} – ${formatPdfDate(input.periodEnd)}`,
      periodX,
      y,
    );
    doc.text(`Status: ${formatStatus(input.status)}`, periodX, y + 12);
    if (input.reference) {
      doc.text(`Reference: ${input.reference}`, periodX, y + 24);
    }

    y = Math.max(employeeY, y + 40) + 12;

    const columnWidth = (pageWidth - 16) / 2;
    const earningsX = left;
    const deductionsX = left + columnWidth + 16;

    doc.rect(earningsX, y, columnWidth, 20).fill('#f8fafc');
    doc.rect(deductionsX, y, columnWidth, 20).fill('#f8fafc');
    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(9);
    doc.text('Earnings', earningsX + 8, y + 6);
    doc.text('Deductions', deductionsX + 8, y + 6);
    y += 28;

    let earningsY = y;
    let deductionsY = y;

    drawSummaryRow(
      doc,
      'Gross pay',
      formatMoney(input.grossAmount, input.currency),
      earningsX,
      earningsY,
      columnWidth,
    );
    earningsY += 14;

    drawSummaryRow(
      doc,
      'Taxable income',
      formatMoney(input.taxableIncome, input.currency),
      earningsX,
      earningsY,
      columnWidth,
    );
    earningsY += 14;

    if (input.rentRelief > 0) {
      drawSummaryRow(
        doc,
        'Rent relief',
        formatMoney(input.rentRelief, input.currency),
        earningsX,
        earningsY,
        columnWidth,
      );
      earningsY += 14;
    }

    drawSummaryRow(
      doc,
      'PAYE',
      formatMoney(input.payeAmount, input.currency),
      deductionsX,
      deductionsY,
      columnWidth,
    );
    deductionsY += 14;

    drawSummaryRow(
      doc,
      'Pension (employee)',
      formatMoney(input.pensionEmployee, input.currency),
      deductionsX,
      deductionsY,
      columnWidth,
    );
    deductionsY += 14;

    drawSummaryRow(
      doc,
      'NHF',
      formatMoney(input.nhfAmount, input.currency),
      deductionsX,
      deductionsY,
      columnWidth,
    );
    deductionsY += 14;

    drawSummaryRow(
      doc,
      'NHIS',
      formatMoney(input.nhisAmount, input.currency),
      deductionsX,
      deductionsY,
      columnWidth,
    );
    deductionsY += 14;

    drawSummaryRow(
      doc,
      'Total deductions',
      formatMoney(totalDeductions, input.currency),
      deductionsX,
      deductionsY,
      columnWidth,
      true,
    );
    deductionsY += 14;

    y = Math.max(earningsY, deductionsY) + 16;
    doc
      .moveTo(left, y)
      .lineTo(left + pageWidth, y)
      .strokeColor('#e2e8f0')
      .stroke();
    y += 16;

    doc.rect(left, y, pageWidth, 28).fill('#f1f5f9');
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#0f172a')
      .text('Net pay', left + 8, y + 9);
    doc.text(formatMoney(input.netAmount, input.currency), left, y + 9, {
      width: pageWidth - 8,
      align: 'right',
    });
    y += 40;

    if (input.pensionEmployer > 0) {
      drawSummaryRow(
        doc,
        'Employer pension',
        formatMoney(input.pensionEmployer, input.currency),
        left,
        y,
        pageWidth,
      );
      y += 18;
    }

    if (input.bankName || input.accountName || input.accountNumber) {
      y += 8;
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#0f172a')
        .text('Payment details', left, y);
      y += 14;
      doc.font('Helvetica').fontSize(9).fillColor('#334155');
      if (input.accountName) {
        doc.text(`Account name: ${input.accountName}`, left, y);
        y += 12;
      }
      if (input.bankName) {
        doc.text(`Bank: ${input.bankName}`, left, y);
        y += 12;
      }
      if (input.accountNumber) {
        doc.text(`Account number: ${input.accountNumber}`, left, y);
      }
    }

    doc.end();
  });
}
