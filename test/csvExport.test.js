const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { writeCsv } = require('../src/csvExport');

test('writes raw flat CSV using the selected delimiter without quoting values', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'export.csv');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'name', type: 'string' },
      { name: 'flags', type: 'array', elementType: 'boolean' },
    ],
  };
  const pages = [{
    startRecord: 2,
    rows: [
      { name: 'North; West', flags: [true, false] },
      { name: 'South', flags: [] },
    ],
  }];

  await writeCsv(filePath, schema, pages, 2, ';');

  assert.equal(
    await fs.readFile(filePath, 'utf8'),
    '#;name;flags\n3;North; West;true, false\n4;South;\n',
  );
});

test('preserves row order and record numbers across multiple CSV pages', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'multi-page.csv');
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

  await writeCsv(filePath, schema, pages, 3, ';');

  assert.equal(
    await fs.readFile(filePath, 'utf8'),
    '#;value\n1;first\n2;second\n3;third\n',
  );
});

test('supports tab, comma, and a valid custom CSV delimiter', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'value', type: 'string' }],
  };
  const pages = [{
    startRecord: 0,
    rows: [{ value: 'first' }, { value: 'second' }],
  }];
  const delimiters = [
    { name: 'tab', value: '\t' },
    { name: 'comma', value: ',' },
    { name: 'custom', value: '|' },
  ];

  for (const { name, value } of delimiters) {
    const filePath = path.join(directory, `${name}.csv`);
    await writeCsv(filePath, schema, pages, 2, value);
    assert.equal(
      await fs.readFile(filePath, 'utf8'),
      `#${value}value\n1${value}first\n2${value}second\n`,
    );
  }
});

test('writes enum labels with raw values and falls back to the raw value without a label', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'enums.csv');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'direction', type: 'enum', representation: 'u16' },
      { name: 'unknown', type: 'enum', representation: 'u16' },
    ],
  };
  const pages = [{
    startRecord: 0,
    rows: [{
      direction: { enumValue: 2, label: 'North' },
      unknown: { enumValue: 7, label: null },
    }],
  }];

  await writeCsv(filePath, schema, pages, 1, ';');

  assert.equal(
    await fs.readFile(filePath, 'utf8'),
    '#;direction;unknown\n1;North (2);7\n',
  );
});

test('rejects custom delimiters that cannot be used safely', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'invalid.csv');
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'value', type: 'string' }],
  };
  const pages = [{ startRecord: 0, rows: [{ value: 'sample' }] }];

  await assert.rejects(writeCsv(filePath, schema, pages, 1, '\n'), /one character other than a quote or line break/);
  await assert.rejects(writeCsv(filePath, schema, pages, 1, '"'), /one character other than a quote or line break/);
  await assert.rejects(writeCsv(filePath, schema, pages, 1, '||'), /one character other than a quote or line break/);
  await assert.rejects(fs.access(filePath), { code: 'ENOENT' });
});
