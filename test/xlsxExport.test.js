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
