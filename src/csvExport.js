const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { validateSchema } = require('./datalog');
const { flattenColumns } = require('./xlsxExport');

function validateDelimiter(delimiter) {
  if (
    typeof delimiter !== 'string'
    || Array.from(delimiter).length !== 1
    || delimiter === '"'
    || delimiter === '\r'
    || delimiter === '\n'
  ) {
    throw new Error('The CSV delimiter must be one character other than a quote or line break.');
  }
}

function formatScalar(value) {
  if (value && typeof value === 'object' && 'enumValue' in value) {
    const rawValue = String(value.enumValue);
    return value.label === null ? rawValue : `${value.label} (${rawValue})`;
  }
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return String(value);
  }
  return String(value);
}

function formatCell(value) {
  return Array.isArray(value)
    ? value.map(formatScalar).join(', ')
    : formatScalar(value);
}

function valueAtPath(row, valuePath) {
  return valuePath.reduce((value, key) => value?.[key], row);
}

async function writeCsv(filePath, schema, pages, expectedRows, delimiter) {
  validateSchema(schema);
  validateDelimiter(delimiter);
  const columns = flattenColumns(schema.fields);
  if (columns.length === 0) {
    throw new Error('Add at least one field to the cluster before exporting.');
  }
  if (!Number.isInteger(expectedRows) || expectedRows < 0) {
    throw new Error('The expected CSV record count must be a non-negative integer.');
  }

  const temporaryPath = path.join(
    path.dirname(filePath),
    `.${path.basename(filePath)}.${crypto.randomUUID()}.tmp`,
  );
  let handle;
  let writtenRows = 0;
  try {
    handle = await fs.open(temporaryPath, 'wx');
    await handle.writeFile(['#', ...columns.map((column) => column.name)].join(delimiter) + '\n');

    for await (const page of pages) {
      const lines = [];
      for (let rowIndex = 0; rowIndex < page.rows.length; rowIndex += 1) {
        const row = page.rows[rowIndex];
        const values = [
          page.startRecord + rowIndex + 1,
          ...columns.map((column) => formatCell(valueAtPath(row, column.path))),
        ];
        lines.push(values.join(delimiter));
      }
      await handle.writeFile(`${lines.join('\n')}\n`);
      writtenRows += page.rows.length;
    }
    if (writtenRows !== expectedRows) {
      throw new Error(`Expected ${expectedRows} records for export, but read ${writtenRows}.`);
    }

    await handle.close();
    handle = undefined;
    await fs.rename(temporaryPath, filePath);
  } catch (error) {
    if (handle) {
      try {
        await handle.close();
      } catch (closeError) {
        error = new AggregateError([error, closeError], 'The CSV export failed and its file could not be closed.');
      }
    }
    try {
      await fs.rm(temporaryPath, { force: true });
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'The CSV export failed and its temporary file could not be removed.');
    }
    throw error;
  }
}

module.exports = { validateDelimiter, writeCsv };
