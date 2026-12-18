const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const ExcelJS = require('exceljs');
const { validateSchema } = require('./datalog');

const MAX_EXCEL_ROWS = 1_048_576;
const MAX_EXCEL_COLUMNS = 16_384;
const MAX_CELL_CHARACTERS = 32_767;

function flattenColumns(fields, prefix = [], parentName = '') {
  const columns = [];
  for (const field of fields) {
    const name = parentName ? `${parentName}.${field.name}` : field.name;
    const valuePath = [...prefix, field.name];
    if (field.type === 'cluster') {
      columns.push(...flattenColumns(field.fields, valuePath, name));
    } else {
      columns.push({ name, path: valuePath });
    }
  }
  return columns;
}

function buildStructuredLayout(fields) {
  const columns = [];
  const clusterHeaders = [];
  const leafHeaders = [];
  let headerRowCount = 0;

  function visit(nodes, parentPath, depth) {
    for (const field of nodes) {
      const valuePath = [...parentPath, field.name];
      if (field.type === 'cluster') {
        if (field.fields.length === 0) {
          continue;
        }
        const startColumn = columns.length + 2;
        visit(field.fields, valuePath, depth + 1);
        const endColumn = columns.length + 1;
        if (endColumn >= startColumn) {
          clusterHeaders.push({ name: field.name, depth, startColumn, endColumn });
        }
      } else {
        const column = columns.length + 2;
        columns.push({ name: field.name, path: valuePath });
        leafHeaders.push({ name: field.name, depth, column });
        headerRowCount = Math.max(headerRowCount, depth + 1);
      }
    }
  }

  visit(fields, [], 0);

  const rows = Array.from(
    { length: headerRowCount },
    () => Array(columns.length + 1).fill(null),
  );
  const merges = [];
  if (headerRowCount > 0) {
    rows[0][0] = '#';
    if (headerRowCount > 1) {
      merges.push([1, 1, headerRowCount, 1]);
    }
  }

  for (const header of clusterHeaders) {
    const row = header.depth + 1;
    rows[header.depth][header.startColumn - 1] = header.name;
    if (header.startColumn < header.endColumn) {
      merges.push([row, header.startColumn, row, header.endColumn]);
    }
  }
  for (const header of leafHeaders) {
    rows[header.depth][header.column - 1] = header.name;
    if (header.depth + 1 < headerRowCount) {
      merges.push([header.depth + 1, header.column, headerRowCount, header.column]);
    }
  }

  return {
    columns,
    rows,
    merges,
    headerNames: [
      ...clusterHeaders.map((header) => header.name),
      ...leafHeaders.map((header) => header.name),
    ],
    headerRowCount,
  };
}

function formatScalar(value) {
  if (value && typeof value === 'object' && 'enumValue' in value) {
    const rawValue = String(value.enumValue);
    return value.label === null ? rawValue : `${value.label} (${rawValue})`;
  }
  return value === null || value === undefined ? '' : value;
}

function formatCell(value) {
  const formatted = Array.isArray(value)
    ? value.map(formatScalar).join(', ')
    : formatScalar(value);
  if (typeof formatted === 'number' && !Number.isFinite(formatted)) {
    return String(formatted);
  }
  if (typeof formatted === 'string' && formatted.length > MAX_CELL_CHARACTERS) {
    throw new Error(`An exported cell exceeds Excel's ${MAX_CELL_CHARACTERS}-character limit.`);
  }
  return formatted;
}

function valueAtPath(row, valuePath) {
  return valuePath.reduce((value, key) => value?.[key], row);
}

async function writeXlsx(filePath, schema, pages, expectedRows, layout = 'flat') {
  validateSchema(schema);
  if (layout !== 'flat' && layout !== 'structured') {
    throw new Error(`Unsupported Excel export layout: ${String(layout)}.`);
  }
  const structuredLayout = layout === 'structured'
    ? buildStructuredLayout(schema.fields)
    : undefined;
  const columns = structuredLayout?.columns || flattenColumns(schema.fields);
  const headerRowCount = structuredLayout?.headerRowCount || 1;
  if (columns.length === 0) {
    throw new Error('Add at least one field to the cluster before exporting.');
  }
  if (columns.length + 1 > MAX_EXCEL_COLUMNS) {
    throw new Error(`Excel supports a maximum of ${MAX_EXCEL_COLUMNS - 1} record fields.`);
  }
  if (!Number.isInteger(expectedRows) || expectedRows < 0 || expectedRows + headerRowCount > MAX_EXCEL_ROWS) {
    throw new Error(`Excel supports a maximum of ${MAX_EXCEL_ROWS - headerRowCount} records for this header layout.`);
  }
  const headerNames = structuredLayout
    ? structuredLayout.headerNames
    : columns.map((column) => column.name);
  for (const name of headerNames) {
    if (name.length > MAX_CELL_CHARACTERS) {
      throw new Error(`The column name "${name}" exceeds Excel's ${MAX_CELL_CHARACTERS}-character limit.`);
    }
  }

  const temporaryPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${crypto.randomUUID()}.tmp`,
  );
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    filename: temporaryPath,
    useStyles: false,
    useSharedStrings: false,
  });
  let writtenRows = 0;

  try {
    const worksheet = workbook.addWorksheet('Records');
    if (structuredLayout) {
      const headerRows = structuredLayout.rows.map((row) => worksheet.addRow(row));
      for (const [startRow, startColumn, endRow, endColumn] of structuredLayout.merges) {
        worksheet.mergeCells(startRow, startColumn, endRow, endColumn);
      }
      headerRows.forEach((row) => row.commit());
    } else {
      worksheet.addRow(['#', ...columns.map((column) => column.name)]).commit();
    }

    for await (const page of pages) {
      for (let rowIndex = 0; rowIndex < page.rows.length; rowIndex += 1) {
        const row = page.rows[rowIndex];
        worksheet.addRow([
          page.startRecord + rowIndex + 1,
          ...columns.map((column) => formatCell(valueAtPath(row, column.path))),
        ]).commit();
        writtenRows += 1;
      }
    }
    if (writtenRows !== expectedRows) {
      throw new Error(`Expected ${expectedRows} records for export, but read ${writtenRows}.`);
    }

    await workbook.commit();
    await fs.rename(temporaryPath, filePath);
  } catch (error) {
    workbook.zip.abort();
    try {
      await fs.rm(temporaryPath, { force: true });
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'The Excel export failed and its temporary file could not be removed.');
    }
    throw error;
  }
}

module.exports = { flattenColumns, writeXlsx };
