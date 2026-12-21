const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const ExcelJS = require('exceljs');
const test = require('node:test');
const { writeXlsx } = require('../src/xlsxExport');

test('writes flattened records and comma-joined arrays to an Excel workbook', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'export.xlsx');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      {
        name: 'details',
        type: 'cluster',
        fields: [
          { name: 'enabled', type: 'boolean' },
          { name: 'label', type: 'string' },
        ],
      },
      { name: 'flags', type: 'array', elementType: 'boolean' },
      { name: 'direction', type: 'enum', representation: 'u16' },
    ],
  };
  const pages = [
    {
      startRecord: 3,
      rows: [{
        details: { enabled: true, label: 'sample' },
        flags: [true, false],
        direction: { enumValue: 2, label: 'North' },
      }],
    },
  ];

  await writeXlsx(filePath, schema, pages, 1);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const worksheet = workbook.getWorksheet('Records');
  assert.deepEqual(worksheet.getRow(1).values.slice(1), [
    '#',
    'details.enabled',
    'details.label',
    'flags',
    'direction',
  ]);
  assert.deepEqual(worksheet.getRow(2).values.slice(1), [
    4,
    true,
    'sample',
    'true, false',
    'North (2)',
  ]);
});

test('preserves row order and record numbers across multiple XLSX pages', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'multi-page.xlsx');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'value', type: 'string' }],
  };
  const pages = [
    { startRecord: 0, rows: [{ value: 'first' }, { value: 'second' }] },
    { startRecord: 2, rows: [{ value: 'third' }] },
  ];

  await writeXlsx(filePath, schema, pages, 3);

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const worksheet = workbook.getWorksheet('Records');
  assert.deepEqual(
    [2, 3, 4].map((rowNumber) => worksheet.getRow(rowNumber).values.slice(1)),
    [[1, 'first'], [2, 'second'], [3, 'third']],
  );
});

test('writes recursive cluster headers with horizontal and vertical merged cells', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'structured.xlsx');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'id', type: 'string' },
      {
        name: 'Settings',
        type: 'cluster',
        fields: [
          { name: 'Enabled', type: 'boolean' },
          {
            name: 'Range',
            type: 'cluster',
            fields: [
              { name: 'Min', type: 'dbl' },
              { name: 'Max', type: 'dbl' },
            ],
          },
        ],
      },
      { name: 'Unused', type: 'cluster', fields: [] },
      { name: 'Result', type: 'u16' },
    ],
  };
  const pages = [{
    startRecord: 0,
    rows: [{
      id: 'sample',
      Settings: {
        Enabled: true,
        Range: { Min: 1.5, Max: 9.5 },
      },
      Result: 42,
    }],
  }];

  await writeXlsx(filePath, schema, pages, 1, 'structured');

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);
  const worksheet = workbook.getWorksheet('Records');
  assert.deepEqual([
    worksheet.getCell('A1').value,
    worksheet.getCell('B1').value,
    worksheet.getCell('C1').value,
    worksheet.getCell('D2').value,
    worksheet.getCell('C2').value,
    worksheet.getCell('D3').value,
    worksheet.getCell('E3').value,
    worksheet.getCell('F1').value,
  ], ['#', 'id', 'Settings', 'Range', 'Enabled', 'Min', 'Max', 'Result']);
  assert.deepEqual([...worksheet.model.merges].sort(), [
    'A1:A3',
    'B1:B3',
    'C1:E1',
    'C2:C3',
    'D2:E2',
    'F1:F3',
  ]);
  assert.deepEqual(worksheet.getRow(4).values.slice(1), [
    1,
    'sample',
    true,
    1.5,
    9.5,
    42,
  ]);
});

test('does not leave an output file when an Excel cell is too long', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'invalid.xlsx');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'text', type: 'string' }],
  };
  const pages = [{ startRecord: 0, rows: [{ text: 'x'.repeat(32_768) }] }];

  await assert.rejects(writeXlsx(filePath, schema, pages, 1), /Excel's 32767-character limit/);
  await assert.rejects(fs.access(filePath), { code: 'ENOENT' });
});

test('rejects XLSX row and column limits without creating output files', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const rowLimitPath = path.join(directory, 'row-limit.xlsx');
  const columnLimitPath = path.join(directory, 'column-limit.xlsx');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const singleFieldSchema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'value', type: 'u8' }],
  };
  await assert.rejects(
    writeXlsx(rowLimitPath, singleFieldSchema, [], 1_048_576),
    /maximum of 1048575 records/,
  );
  await assert.rejects(fs.access(rowLimitPath), { code: 'ENOENT' });

  const tooManyFieldsSchema = {
    name: 'Record',
    type: 'cluster',
    fields: Array.from(
      { length: 16_384 },
      (_, index) => ({ name: `field${index}`, type: 'u8' }),
    ),
  };
  await assert.rejects(
    writeXlsx(columnLimitPath, tooManyFieldsSchema, [], 0),
    /maximum of 16383 record fields/,
  );
  await assert.rejects(fs.access(columnLimitPath), { code: 'ENOENT' });
});
