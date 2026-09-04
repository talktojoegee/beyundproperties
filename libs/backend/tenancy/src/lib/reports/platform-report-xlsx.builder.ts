import ExcelJS from 'exceljs';
import {
  ReportDocument,
  formatLagosDateTime,
} from './platform-report.document';

const BRAND = 'FFD21010';
const INK = 'FF18181B';
const MUTED = 'FF71717A';
const HEADER_FILL = 'FFFAFAFA';
const WHITE = 'FFFFFFFF';

export async function buildPlatformReportXlsx(
  doc: ReportDocument,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = doc.platformName;
  workbook.lastModifiedBy = doc.generatedBy;
  workbook.created = doc.generatedAt;
  workbook.modified = doc.generatedAt;
  workbook.company = doc.platformName;

  const cover = workbook.addWorksheet('Summary', {
    views: [{ showGridLines: false }],
  });
  cover.columns = [{ width: 36 }, { width: 42 }, { width: 28 }];

  cover.mergeCells('A1:C1');
  cover.getCell('A1').value = doc.platformName.toUpperCase();
  cover.getCell('A1').font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: BRAND },
  };

  cover.mergeCells('A2:C2');
  cover.getCell('A2').value = doc.title;
  cover.getCell('A2').font = {
    name: 'Calibri',
    size: 20,
    bold: true,
    color: { argb: INK },
  };

  cover.mergeCells('A3:C3');
  cover.getCell('A3').value = doc.subtitle;
  cover.getCell('A3').font = {
    name: 'Calibri',
    size: 11,
    color: { argb: MUTED },
  };

  cover.getCell('A5').value = 'Generated';
  cover.getCell('B5').value =
    `${formatLagosDateTime(doc.generatedAt)} (${doc.timezone})`;
  cover.getCell('A6').value = 'Prepared by';
  cover.getCell('B6').value = doc.generatedBy;
  cover.getCell('A7').value = 'Window';
  cover.getCell('B7').value = doc.dateRange
    ? `${doc.windowLabel} (${doc.dateRange})`
    : doc.windowLabel;
  ['A5', 'A6', 'A7'].forEach((ref) => {
    cover.getCell(ref).font = {
      name: 'Calibri',
      size: 10,
      color: { argb: MUTED },
    };
  });
  ['B5', 'B6', 'B7'].forEach((ref) => {
    cover.getCell(ref).font = {
      name: 'Calibri',
      size: 10,
      color: { argb: INK },
    };
  });

  cover.getCell('A9').value = 'Key figures';
  cover.getCell('A9').font = {
    name: 'Calibri',
    size: 12,
    bold: true,
    color: { argb: INK },
  };

  const headerRow = cover.getRow(10);
  headerRow.values = ['Metric', 'Value'];
  styleHeader(headerRow, 2);

  doc.kpis.forEach((kpi, index) => {
    const row = cover.getRow(11 + index);
    row.values = [kpi.label, kpi.value];
    row.font = { name: 'Calibri', size: 10, color: { argb: INK } };
    if (index % 2 === 0) {
      row.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: HEADER_FILL },
      };
      row.getCell(2).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: HEADER_FILL },
      };
    }
  });

  let noteRow = 12 + doc.kpis.length;
  if (doc.notes && doc.notes.length > 0) {
    cover.getCell(`A${noteRow}`).value = 'Notes';
    cover.getCell(`A${noteRow}`).font = {
      name: 'Calibri',
      size: 12,
      bold: true,
      color: { argb: INK },
    };
    noteRow += 1;
    for (const note of doc.notes) {
      cover.mergeCells(`A${noteRow}:C${noteRow}`);
      cover.getCell(`A${noteRow}`).value = `• ${note}`;
      cover.getCell(`A${noteRow}`).font = {
        name: 'Calibri',
        size: 10,
        color: { argb: MUTED },
      };
      noteRow += 1;
    }
  }

  cover.getCell(`A${noteRow + 1}`).value =
    'This workbook was generated from live Control Centre data. Do not circulate outside the operator team.';
  cover.getCell(`A${noteRow + 1}`).font = {
    name: 'Calibri',
    size: 9,
    italic: true,
    color: { argb: MUTED },
  };

  for (const table of doc.tables) {
    const sheet = workbook.addWorksheet(safeSheetName(table.title), {
      views: [{ state: 'frozen', ySplit: 1 }],
    });
    sheet.columns = table.columns.map((col) => ({
      header: col.header,
      key: col.key,
      width: Math.max(14, Math.round((col.width ?? 1) * 18)),
      style: {
        font: { name: 'Calibri', size: 10, color: { argb: INK } },
        alignment: {
          vertical: 'middle',
          horizontal: col.align === 'right' ? 'right' : 'left',
        },
      },
    }));
    styleHeader(sheet.getRow(1), table.columns.length);
    for (const [index, row] of table.rows.entries()) {
      const added = sheet.addRow(
        table.columns.map((col) => {
          const value = row[col.key];
          return value == null ? '' : value;
        }),
      );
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
      from: { row: 1, column: 1 },
      to: { row: 1, column: table.columns.length },
    };
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

function styleHeader(row: ExcelJS.Row, columns: number) {
  row.height = 22;
  row.font = { name: 'Calibri', size: 10, bold: true, color: { argb: WHITE } };
  row.alignment = { vertical: 'middle' };
  for (let i = 1; i <= columns; i += 1) {
    const cell = row.getCell(i);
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

function safeSheetName(title: string) {
  const cleaned = title
    .replace(/[\\/?*[\]]/g, ' ')
    .trim()
    .slice(0, 31);
  return cleaned || 'Sheet';
}
