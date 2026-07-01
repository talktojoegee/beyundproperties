import PDFDocument from 'pdfkit';

export interface InvoicePdfLineItem {
  description: string;
  productName: string | null;
  productSku: string | null;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  taxAmount: string;
  lineTotal: string;
}

export interface InvoicePdfInput {
  tenantName: string;
  invoiceNumber: string;
  title: string;
  status: string;
  invoiceDate: Date | null;
  dueDate: Date | null;
  locationName: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  contactCompany: string | null;
  leadTitle: string | null;
  createdByName: string | null;
  amount: string;
  discountAmount: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  notes: string | null;
  lineItems: InvoicePdfLineItem[];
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
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const year = date.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function formatStatus(status: string) {
  return status.replace(/_/g, ' ');
}

export function buildInvoicePdf(input: InvoicePdfInput): Promise<Buffer> {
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

    doc.fontSize(10).fillColor('#64748b').text(input.tenantName, left, y);
    y += 16;

    doc
      .fontSize(22)
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .text('INVOICE', left, y);
    doc
      .fontSize(12)
      .fillColor('#334155')
      .font('Helvetica')
      .text(input.invoiceNumber, left + pageWidth - 120, y, {
        width: 120,
        align: 'right',
      });
    y += 28;

    doc.fontSize(11).fillColor('#0f172a').text(input.title, left, y);
    y += 18;

    doc.fontSize(9).fillColor('#64748b');
    doc.text(`Status: ${formatStatus(input.status)}`, left, y);
    if (input.locationName) {
      doc.text(`Location: ${input.locationName}`, left + 180, y);
    }
    y += 24;

    const billToX = left;
    const datesX = left + pageWidth / 2;

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#0f172a')
      .text('Bill to', billToX, y);
    doc.text('Dates', datesX, y);
    y += 14;

    doc.font('Helvetica').fontSize(9).fillColor('#334155');
    let billToY = y;

    if (input.contactName) {
      doc.text(input.contactName, billToX, billToY);
      billToY += 12;
    }
    if (input.contactCompany) {
      doc.text(input.contactCompany, billToX, billToY);
      billToY += 12;
    }
    if (input.leadTitle) {
      doc.text(`Lead: ${input.leadTitle}`, billToX, billToY);
      billToY += 12;
    }
    if (input.contactEmail) {
      doc.text(input.contactEmail, billToX, billToY);
      billToY += 12;
    }
    if (input.contactPhone) {
      doc.text(input.contactPhone, billToX, billToY);
      billToY += 12;
    }
    if (!input.contactName && !input.leadTitle) {
      doc.fillColor('#94a3b8').text('—', billToX, billToY);
      billToY += 12;
    }

    doc.fillColor('#334155');
    doc.text(`Invoice date: ${formatPdfDate(input.invoiceDate)}`, datesX, y);
    doc.text(`Due date: ${formatPdfDate(input.dueDate)}`, datesX, y + 12);
    if (input.createdByName) {
      doc.text(`Raised by: ${input.createdByName}`, datesX, y + 24);
    }

    y = Math.max(billToY, y + 36) + 12;

    const col = {
      item: left,
      qty: left + pageWidth * 0.46,
      unit: left + pageWidth * 0.54,
      total: left + pageWidth * 0.78,
    };

    doc.rect(left, y, pageWidth, 20).fill('#f1f5f9');
    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(8);
    doc.text('ITEM', col.item + 6, y + 6);
    doc.text('QTY', col.qty, y + 6);
    doc.text('UNIT', col.unit, y + 6);
    doc.text('TOTAL', col.total, y + 6, {
      width: pageWidth * 0.2,
      align: 'right',
    });
    y += 24;

    doc.font('Helvetica').fontSize(8).fillColor('#0f172a');

    if (input.lineItems.length === 0) {
      doc.fillColor('#94a3b8').text('No line items', col.item + 6, y);
      y += 20;
    } else {
      for (const item of input.lineItems) {
        if (y > doc.page.height - 160) {
          doc.addPage();
          y = doc.page.margins.top;
        }

        const itemName = item.productName ?? item.description;
        const rowHeight = item.productSku ? 28 : 20;

        doc.fillColor('#0f172a').text(itemName, col.item + 6, y, {
          width: pageWidth * 0.4,
        });
        if (item.productSku) {
          doc
            .fillColor('#64748b')
            .fontSize(7)
            .text(item.productSku, col.item + 6, y + 11);
          doc.fontSize(8);
        }
        doc.fillColor('#0f172a');
        doc.text(item.quantity, col.qty, y);
        doc.text(formatNaira(item.unitPrice), col.unit, y);
        doc.text(formatNaira(item.lineTotal), col.total, y, {
          width: pageWidth * 0.2,
          align: 'right',
        });
        y += rowHeight;
      }
    }

    y += 8;
    doc
      .moveTo(left, y)
      .lineTo(left + pageWidth, y)
      .strokeColor('#e2e8f0')
      .stroke();
    y += 16;

    const totalX = left + pageWidth * 0.55;
    const totalPaid = Number.parseFloat(input.paidAmount ?? '0');
    const totalAmount = Number.parseFloat(input.totalAmount);
    const balanceDue = Math.max(totalAmount - totalPaid, 0);

    const summaryRows: Array<[string, string, boolean?]> = [
      ['Subtotal', formatNaira(input.amount)],
      ['Discount', `-${formatNaira(input.discountAmount)}`],
      ['Tax', formatNaira(input.taxAmount)],
      ['Total', formatNaira(input.totalAmount), true],
      ['Paid', formatNaira(input.paidAmount)],
      ['Balance due', formatNaira(balanceDue), true],
    ];

    for (const [label, value, bold] of summaryRows) {
      doc
        .font(bold ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(9)
        .fillColor('#334155');
      doc.text(label, totalX, y);
      doc.text(value, totalX + 100, y, {
        width: pageWidth * 0.45 - 100,
        align: 'right',
      });
      y += 14;
    }

    if (input.notes?.trim()) {
      y += 12;
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#0f172a')
        .text('Notes', left, y);
      y += 12;
      doc
        .font('Helvetica')
        .fillColor('#475569')
        .text(input.notes.trim(), left, y, {
          width: pageWidth,
        });
    }

    doc.end();
  });
}
