import PDFDocument from 'pdfkit';

export interface LeaseReceiptLineItem {
  description: string;
  amount: string;
  category?: string;
}

export interface LeaseReceiptPaymentItem {
  description: string;
  amount: string;
  method: string;
  paidAt: Date;
  reference?: string | null;
}

export interface LeaseReceiptPdfInput {
  tenantName: string;
  receiptNumber: string;
  documentTitle?: string;
  numberLabel?: string;
  watermarkName?: string;
  watermarkLogo?: Buffer | null;
  issuedAt: Date;
  unitNumber: string;
  residentName: string;
  residentEmail: string | null;
  residentPhone: string | null;
  leaseStart: Date;
  leaseEnd: Date | null;
  leaseStatus: string;
  invoiceLines: LeaseReceiptLineItem[];
  paymentLines: LeaseReceiptPaymentItem[];
  invoiceTotal: string;
  amountPaid: string;
  balanceDue: string;
}

function formatNaira(value: string | number) {
  const num = typeof value === 'string' ? Number.parseFloat(value) : value;
  if (!Number.isFinite(num)) {
    return '₦0.00';
  }
  return `₦${num.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPdfDate(date: Date | null) {
  if (!date) {
    return '—';
  }
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function methodLabel(method: string) {
  return method.replace(/_/g, ' ');
}

function drawSectionTitle(
  doc: PDFKit.PDFDocument,
  title: string,
  left: number,
  y: number,
) {
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#0f172a')
    .text(title, left, y);
  return y + 16;
}

function drawWatermark(doc: PDFKit.PDFDocument, input: LeaseReceiptPdfInput) {
  const name = (input.watermarkName || input.tenantName || '').trim();
  doc.save();
  doc.translate(doc.page.width / 2, doc.page.height / 2);
  doc.rotate(-32);
  let drewLogo = false;
  if (input.watermarkLogo?.length) {
    try {
      doc.opacity(0.14);
      doc.image(input.watermarkLogo, -120, -120, {
        fit: [240, 240],
        align: 'center',
        valign: 'center',
      });
      drewLogo = true;
    } catch {
      drewLogo = false;
    }
  }
  if (!drewLogo && name) {
    doc.opacity(0.1);
    doc
      .font('Helvetica-Bold')
      .fontSize(34)
      .fillColor('#c00000')
      .text(name, -250, -16, { width: 500, align: 'center' });
  }
  doc.restore();
}

function ensureSpace(
  doc: PDFKit.PDFDocument,
  y: number,
  needed: number,
): number {
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (y + needed <= bottom) {
    return y;
  }
  doc.addPage();
  return doc.page.margins.top;
}

export function buildLeaseReceiptPdf(
  input: LeaseReceiptPdfInput,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.on('pageAdded', () => drawWatermark(doc, input));
    drawWatermark(doc, input);

    const left = doc.page.margins.left;
    const pageWidth =
      doc.page.width - doc.page.margins.left - doc.page.margins.right;
    let y = doc.page.margins.top;

    doc
      .fontSize(10)
      .fillColor('#64748b')
      .text(input.tenantName.toUpperCase(), left, y);
    y += 18;

    doc
      .fontSize(22)
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .text(input.documentTitle ?? 'Lease payment receipt', left, y);
    y += 28;

    doc.font('Helvetica').fontSize(10).fillColor('#64748b');
    doc.text(
      `${input.numberLabel ?? 'Receipt No'}: ${input.receiptNumber}`,
      left,
      y,
    );
    doc.text(
      `Date: ${formatPdfDate(input.issuedAt)}`,
      left + pageWidth / 2,
      y,
      {
        width: pageWidth / 2,
        align: 'right',
      },
    );
    y += 24;

    doc
      .moveTo(left, y)
      .lineTo(left + pageWidth, y)
      .strokeColor('#e2e8f0')
      .stroke();
    y += 16;

    y = drawSectionTitle(doc, 'Received from', left, y);
    doc.font('Helvetica').fontSize(10).fillColor('#334155');
    doc.text(input.residentName, left, y);
    y += 14;
    if (input.residentEmail) {
      doc.text(input.residentEmail, left, y);
      y += 14;
    }
    if (input.residentPhone) {
      doc.text(input.residentPhone, left, y);
      y += 14;
    }
    y += 10;

    y = drawSectionTitle(doc, 'Lease details', left, y);
    doc.font('Helvetica').fontSize(10).fillColor('#334155');
    for (const [label, value] of [
      ['Unit', input.unitNumber],
      [
        'Lease term',
        `${formatPdfDate(input.leaseStart)} – ${formatPdfDate(input.leaseEnd)}`,
      ],
      ['Status', input.leaseStatus],
    ] as const) {
      doc.text(label, left, y);
      doc.text(value, left + 140, y);
      y += 14;
    }
    y += 10;

    y = ensureSpace(doc, y, 80);
    y = drawSectionTitle(doc, 'Charges breakdown', left, y);
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#64748b');
    doc.text('Description', left, y);
    doc.text('Amount', left + pageWidth - 90, y, { width: 90, align: 'right' });
    y += 12;
    doc
      .moveTo(left, y)
      .lineTo(left + pageWidth, y)
      .strokeColor('#e2e8f0')
      .stroke();
    y += 10;

    doc.font('Helvetica').fontSize(10).fillColor('#334155');
    for (const line of input.invoiceLines) {
      y = ensureSpace(doc, y, 28);
      doc.text(line.description, left, y, { width: pageWidth - 110 });
      if (line.category) {
        doc
          .fontSize(8)
          .fillColor('#94a3b8')
          .text(line.category, left, y + 12);
        doc.fontSize(10).fillColor('#334155');
        doc.text(formatNaira(line.amount), left + pageWidth - 90, y, {
          width: 90,
          align: 'right',
        });
        y += 28;
      } else {
        doc.text(formatNaira(line.amount), left + pageWidth - 90, y, {
          width: 90,
          align: 'right',
        });
        y += 16;
      }
    }

    y = ensureSpace(doc, y, 24);
    doc
      .moveTo(left, y)
      .lineTo(left + pageWidth, y)
      .strokeColor('#e2e8f0')
      .stroke();
    y += 10;
    doc.font('Helvetica-Bold').fillColor('#0f172a');
    doc.text('Invoice total', left, y);
    doc.text(formatNaira(input.invoiceTotal), left + pageWidth - 90, y, {
      width: 90,
      align: 'right',
    });
    y += 22;

    y = ensureSpace(doc, y, 80);
    y = drawSectionTitle(doc, 'Payments received', left, y);

    if (!input.paymentLines.length) {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#64748b')
        .text('No payments recorded yet.', left, y);
      y += 18;
    } else {
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#64748b');
      doc.text('Description', left, y);
      doc.text('Date', left + pageWidth - 200, y, { width: 70 });
      doc.text('Amount', left + pageWidth - 90, y, {
        width: 90,
        align: 'right',
      });
      y += 12;
      doc
        .moveTo(left, y)
        .lineTo(left + pageWidth, y)
        .strokeColor('#e2e8f0')
        .stroke();
      y += 10;

      doc.font('Helvetica').fontSize(10).fillColor('#334155');
      for (const payment of input.paymentLines) {
        y = ensureSpace(doc, y, 32);
        doc.text(payment.description, left, y, { width: pageWidth - 220 });
        doc
          .fontSize(8)
          .fillColor('#94a3b8')
          .text(
            `${methodLabel(payment.method)}${
              payment.reference ? ` · Ref ${payment.reference}` : ''
            }`,
            left,
            y + 12,
          );
        doc.fontSize(10).fillColor('#334155');
        doc.text(formatPdfDate(payment.paidAt), left + pageWidth - 200, y, {
          width: 70,
        });
        doc.text(formatNaira(payment.amount), left + pageWidth - 90, y, {
          width: 90,
          align: 'right',
        });
        y += 32;
      }
    }

    y = ensureSpace(doc, y, 80);
    doc
      .moveTo(left, y)
      .lineTo(left + pageWidth, y)
      .strokeColor('#e2e8f0')
      .stroke();
    y += 16;

    y = drawSectionTitle(doc, 'Account summary', left, y);
    doc.font('Helvetica').fontSize(10).fillColor('#334155');
    for (const [label, value] of [
      ['Invoice total', formatNaira(input.invoiceTotal)],
      ['Total paid', formatNaira(input.amountPaid)],
      ['Balance due', formatNaira(input.balanceDue)],
    ] as const) {
      doc.text(label, left, y);
      doc.text(value, left + 140, y);
      y += 14;
    }

    y += 28;
    doc
      .fontSize(9)
      .fillColor('#94a3b8')
      .text(
        'This receipt covers the full lease agreement charges and all payments received to date. Keep a copy for your records.',
        left,
        y,
        { width: pageWidth },
      );

    doc.end();
  });
}

/** @deprecated Use buildLeaseReceiptPdf for consolidated lease receipts. */
export function buildLeasePaymentReceiptPdf(input: {
  tenantName: string;
  receiptNumber: string;
  paidAt: Date;
  paymentType: string;
  amount: string;
  method: string;
  reference: string | null;
  notes: string | null;
  unitNumber: string;
  residentName: string;
  residentEmail: string | null;
  residentPhone: string | null;
  leaseStart: Date;
  leaseEnd: Date | null;
  annualRent: string;
  depositAmount: string | null;
  rentPaid: string;
  depositPaid: string;
  balanceDue: string;
}): Promise<Buffer> {
  return buildLeaseReceiptPdf({
    tenantName: input.tenantName,
    receiptNumber: input.receiptNumber,
    issuedAt: input.paidAt,
    unitNumber: input.unitNumber,
    residentName: input.residentName,
    residentEmail: input.residentEmail,
    residentPhone: input.residentPhone,
    leaseStart: input.leaseStart,
    leaseEnd: input.leaseEnd,
    leaseStatus: 'active',
    invoiceLines: [
      {
        description: 'Annual rent',
        amount: input.annualRent,
        category: 'Rent',
      },
      ...(input.depositAmount && Number(input.depositAmount) > 0
        ? [
            {
              description: 'Amount paid now / deposit',
              amount: input.depositAmount,
              category: 'Initial collection',
            },
          ]
        : []),
    ],
    paymentLines: [
      {
        description:
          input.paymentType === 'deposit'
            ? 'Initial payment'
            : input.paymentType === 'fee'
              ? 'Fee payment'
              : input.paymentType === 'balance'
                ? 'Balance payment'
                : 'Annual rent',
        amount: input.amount,
        method: input.method,
        paidAt: input.paidAt,
        reference: input.reference,
      },
    ],
    invoiceTotal: (
      Number(input.annualRent || 0) + Number(input.depositAmount || 0)
    ).toFixed(2),
    amountPaid: (
      Number(input.rentPaid || 0) + Number(input.depositPaid || 0)
    ).toFixed(2),
    balanceDue: input.balanceDue,
  });
}
