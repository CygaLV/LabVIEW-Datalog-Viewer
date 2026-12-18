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
  await assert.rejects(fs.access(filePath), { code: 'ENOENT' });
});
