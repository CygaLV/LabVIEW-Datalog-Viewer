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

async function writeXlsx(filePath, schema, pages, expectedRows) {
  validateSchema(schema);
  const columns = flattenColumns(schema.fields);
  if (columns.length === 0) {
    throw new Error('Add at least one field to the cluster before exporting.');
  }
  if (columns.length + 1 > MAX_EXCEL_COLUMNS) {
    throw new Error(`Excel supports a maximum of ${MAX_EXCEL_COLUMNS - 1} record fields.`);
  }
  if (!Number.isInteger(expectedRows) || expectedRows < 0 || expectedRows + 1 > MAX_EXCEL_ROWS) {
    throw new Error(`Excel supports a maximum of ${MAX_EXCEL_ROWS - 1} records per worksheet.`);
  }
  for (const column of columns) {
    if (column.name.length > MAX_CELL_CHARACTERS) {
      throw new Error(`The column name "${column.name}" exceeds Excel's ${MAX_CELL_CHARACTERS}-character limit.`);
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
    worksheet.addRow(['#', ...columns.map((column) => column.name)]).commit();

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

module.exports = { writeXlsx };
