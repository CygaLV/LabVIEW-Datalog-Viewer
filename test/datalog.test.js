const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { decodeRecord, openDatalog, readPage } = require('../src/datalog');
const { parseTypeDescriptor } = require('../src/typeDescriptor');

const sampleSchema = {
  name: 'Record',
  type: 'cluster',
  fields: [
    { name: 'id', type: 'string' },
    { name: 'values', type: 'array', elementType: 'dbl' },
  ],
};

const clusterTypeDescriptor = Buffer.from(
  '00000005' +
  '001a4030ffffffff105265636f726420494420537472696e6700' +
  '000c402107426f6f6c65616e' +
  '000c400a074e756d65726963' +
  '0012405000020001000207436c7573746572' +
  '003900f1000000000000000112446174616c6f67205265636f72642e63746c001d40500002000000030e446174616c6f67205265636f726400' +
  '00010004',
  'hex',
);

function makeString(value) {
  const text = Buffer.from(value, 'utf8');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(text.length);
  return Buffer.concat([length, text]);
}

function makeRecord(id, values) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(values.length);
  const numbers = Buffer.alloc(values.length * 8);
  values.forEach((value, index) => numbers.writeDoubleBE(value, index * 8));
  return Buffer.concat([makeString(id), length, numbers]);
}

function makeDatalog(records, typeDescriptor = Buffer.alloc(0)) {
  const headerSize = 16;
  const indexOffset = headerSize + typeDescriptor.length;
  const indexSize = records.length * 4;
  const dataOffset = indexOffset + indexSize;
  const offsets = [];
  let nextOffset = dataOffset;
  for (const record of records) {
    offsets.push(nextOffset);
    nextOffset += record.length;
  }

  const header = Buffer.alloc(headerSize);
  header.write('DTLG', 0, 'ascii');
  header.writeUInt32BE(records.length, 8);
  header.writeUInt32BE(indexOffset, 12);

  const index = Buffer.alloc(indexSize);
  offsets.forEach((offset, indexNumber) => index.writeUInt32BE(offset, indexNumber * 4));
  return Buffer.concat([header, typeDescriptor, index, ...records]);
}

test('decodes cluster strings and arrays of DBL values', () => {
  const decoded = decodeRecord(makeRecord('sample', [1.25, -2.5]), sampleSchema);
  assert.deepEqual(decoded, { id: 'sample', values: [1.25, -2.5] });
});

test('opens a header-only Datalog file with no records', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'empty.dat');
  const header = Buffer.alloc(16);
  header.write('DTLG', 0, 'ascii');
  header.writeUInt32BE(0, 8);
  header.writeUInt32BE(0, 12);
  await fs.writeFile(filePath, header);
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const datalog = await openDatalog(filePath);
  t.after(() => datalog.handle.close());

  assert.equal(datalog.header.recordCount, 0);
});

test('uses embedded type metadata as an editable record type suggestion', async (t) => {
  const doubleBytes = Buffer.alloc(8);
  doubleBytes.writeDoubleBE(3.25);
  const record = Buffer.concat([
    makeString('sample'),
    Buffer.from([1]),
    doubleBytes,
  ]);
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'metadata.dat');
  await fs.writeFile(filePath, makeDatalog([record], clusterTypeDescriptor));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const datalog = await openDatalog(filePath);
  t.after(() => datalog.handle.close());

  assert.deepEqual(datalog.suggestedSchema, {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'Record ID String', type: 'string' },
      {
        name: 'Cluster',
        type: 'cluster',
        fields: [
          { name: 'Boolean', type: 'boolean' },
          { name: 'Numeric', type: 'dbl' },
        ],
      },
    ],
  });
  assert.equal(datalog.typeWarning, undefined);
  const page = await readPage(
    datalog.handle,
    datalog.fileSize,
    datalog.header,
    datalog.suggestedSchema,
    0,
  );
  assert.deepEqual(page.rows, [{
    'Record ID String': 'sample',
    Cluster: { Boolean: true, Numeric: 3.25 },
  }]);
});

test('keeps the file open when its type metadata is unsupported', async (t) => {
  const unsupportedDescriptor = Buffer.from('000000010004ffff00010000', 'hex');
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'unsupported-metadata.dat');
  await fs.writeFile(filePath, makeDatalog([makeString('sample')], unsupportedDescriptor));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const datalog = await openDatalog(filePath);
  t.after(() => datalog.handle.close());

  assert.equal(datalog.header.recordCount, 1);
  assert.equal(datalog.suggestedSchema, undefined);
  assert.match(datalog.typeWarning, /unsupported type 0xffff/);
});

test('detects array types and enum labels from embedded metadata', () => {
  const arrayDescriptor = Buffer.from(
    '00000004' +
    '001a4030ffffffff105265636f726420494420537472696e6700' +
    '000c400a074e756d65726963' +
    '001a40400001ffffffff00010c4e756d65726963204461746100' +
    '003900f1000000000000000112446174616c6f67205265636f72642e63746c001d40500002000000020e446174616c6f67205265636f726400' +
    '00010003',
    'hex',
  );
  const enumDescriptor = Buffer.from(
    '00000003' +
    '001a4030ffffffff105265636f726420494420537472696e6700' +
    '001a401600030354686503466f78054a756d707304456e756d00' +
    '003900f1000000000000000112446174616c6f67205265636f72642e63746c001d40500002000000010e446174616c6f67205265636f726400' +
    '00010002',
    'hex',
  );

  assert.deepEqual(parseTypeDescriptor(arrayDescriptor), {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'Record ID String', type: 'string' },
      { name: 'Numeric Data', type: 'array', elementType: 'dbl' },
    ],
  });
  assert.deepEqual(parseTypeDescriptor(enumDescriptor), {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'Record ID String', type: 'string' },
      {
        name: 'Enum',
        type: 'enum',
        representation: 'u16',
        labels: ['The', 'Fox', 'Jumps'],
      },
    ],
  });
});

test('decodes Booleans inside clusters and arrays', () => {
  const record = Buffer.from([
    ...makeString('sample'),
    1,
    0x3f, 0xf8, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 3, 0, 1, 0,
  ]);
  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'id', type: 'string' },
      {
        name: 'details',
        type: 'cluster',
        fields: [
          { name: 'enabled', type: 'boolean' },
          { name: 'value', type: 'dbl' },
        ],
      },
      { name: 'flags', type: 'array', elementType: 'boolean' },
    ],
  };

  assert.deepEqual(decodeRecord(record, schema), {
    id: 'sample',
    details: { enabled: true, value: 1.5 },
    flags: [false, true, false],
  });
});

test('rejects invalid Boolean byte values', () => {
  assert.throws(
    () => decodeRecord(Buffer.from([2]), {
      name: 'Record',
      type: 'cluster',
      fields: [{ name: 'enabled', type: 'boolean' }],
    }),
    /Invalid Boolean value: 2/,
  );
});

test('decodes all signed and unsigned integer widths plus SGL and DBL', () => {
  const fields = [
    ['i8', 'i8'],
    ['u8', 'u8'],
    ['i16', 'i16'],
    ['u16', 'u16'],
    ['i32', 'i32'],
    ['u32', 'u32'],
    ['i64', 'i64'],
    ['u64', 'u64'],
    ['single', 'sng'],
    ['double', 'dbl'],
  ].map(([name, type]) => ({ name, type }));
  const bytes = Buffer.alloc(1 + 1 + 2 + 2 + 4 + 4 + 8 + 8 + 4 + 8);
  let cursor = 0;
  bytes.writeInt8(-1, cursor); cursor += 1;
  bytes.writeUInt8(254, cursor); cursor += 1;
  bytes.writeInt16BE(-2, cursor); cursor += 2;
  bytes.writeUInt16BE(65534, cursor); cursor += 2;
  bytes.writeInt32BE(-3, cursor); cursor += 4;
  bytes.writeUInt32BE(0xffffffff, cursor); cursor += 4;
  bytes.writeBigInt64BE(-9007199254740993n, cursor); cursor += 8;
  bytes.writeBigUInt64BE(0xffffffffffffffffn, cursor); cursor += 8;
  bytes.writeFloatBE(1.5, cursor); cursor += 4;
  bytes.writeDoubleBE(-2.25, cursor);

  assert.deepEqual(
    decodeRecord(bytes, { name: 'Record', type: 'cluster', fields }),
    {
      i8: -1,
      u8: 254,
      i16: -2,
      u16: 65534,
      i32: -3,
      u32: 0xffffffff,
      i64: '-9007199254740993',
      u64: '18446744073709551615',
      single: 1.5,
      double: -2.25,
    },
  );
});

test('decodes IEEE binary128 EXT values to decimal text', () => {
  const binary128 = Buffer.alloc(32);
  binary128.writeUInt16BE(0x3fff, 0);
  binary128.writeUInt16BE(0xc000, 16);
  const binarySchema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'one', type: 'ext' },
      { name: 'negativeTwo', type: 'ext' },
    ],
  };
  assert.deepEqual(decodeRecord(binary128, binarySchema), {
    one: '1e0',
    negativeTwo: '-2e0',
  });

});

test('rejects unsupported EXT formats in saved record types', () => {
  assert.throws(
    () => decodeRecord(Buffer.alloc(16), {
      name: 'Record',
      type: 'cluster',
      fields: [{ name: 'one', type: 'ext', format: 'x87-80' }],
    }),
    /Only IEEE binary128 EXT values are supported/,
  );
});

test('decodes enum storage and optional labels', () => {
  const decoded = decodeRecord(Buffer.from([0, 2]), {
    name: 'Record',
    type: 'cluster',
    fields: [{
      name: 'movement',
      type: 'enum',
      representation: 'u16',
      labels: ['The', 'Fox', 'Jumps'],
    }],
  });

  assert.deepEqual(decoded, {
    movement: { enumValue: 2, label: 'Jumps' },
  });
});

test('decodes arrays of enums using their configured integer representation', () => {
  const decoded = decodeRecord(Buffer.from([0, 0, 0, 3, 0, 0, 0, 1, 0, 2]), {
    name: 'Record',
    type: 'cluster',
    fields: [{
      name: 'movements',
      type: 'array',
      elementType: 'enum',
      elementRepresentation: 'u16',
      elementLabels: ['The', 'Fox', 'Jumps'],
    }],
  });

  assert.deepEqual(decoded, {
    movements: [
      { enumValue: 0, label: 'The' },
      { enumValue: 1, label: 'Fox' },
      { enumValue: 2, label: 'Jumps' },
    ],
  });
});

test('reads records in pages without loading the complete file', async (t) => {
  const bytes = makeDatalog([
    makeRecord('zero', [0.5]),
    makeRecord('one', [1.5, 2.5]),
    makeRecord('two', [3.5]),
  ]);
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'sample.dat');
  await fs.writeFile(filePath, bytes);
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const datalog = await openDatalog(filePath);
  t.after(() => datalog.handle.close());
  const page = await readPage(datalog.handle, datalog.fileSize, datalog.header, sampleSchema, 1);

  assert.equal(page.startRecord, 1);
  assert.equal(page.recordCount, 3);
  assert.equal(page.hasPrevious, true);
  assert.equal(page.hasNext, false);
  assert.deepEqual(page.rows, [
    { id: 'one', values: [1.5, 2.5] },
    { id: 'two', values: [3.5] },
  ]);
});

test('uses the requested page size and rejects invalid sizes', async (t) => {
  const bytes = makeDatalog([
    makeRecord('zero', [0.5]),
    makeRecord('one', [1.5]),
    makeRecord('two', [2.5]),
  ]);
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'sample.dat');
  await fs.writeFile(filePath, bytes);
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  const datalog = await openDatalog(filePath);
  t.after(() => datalog.handle.close());
  const page = await readPage(datalog.handle, datalog.fileSize, datalog.header, sampleSchema, 0, 2);

  assert.equal(page.rows.length, 2);
  assert.equal(page.hasNext, true);
  await assert.rejects(
    readPage(datalog.handle, datalog.fileSize, datalog.header, sampleSchema, 0, 0),
    /between 1 and 10000/,
  );
});

test('rejects files without the LabVIEW Datalog signature', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'labview-datalog-viewer-'));
  const filePath = path.join(directory, 'not-datalog.dat');
  await fs.writeFile(filePath, Buffer.alloc(32));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));

  await assert.rejects(openDatalog(filePath), /DTLG/);
});

test('reports truncated values rather than returning partial data', () => {
  assert.throws(() => decodeRecord(Buffer.from([0, 0, 0, 3, 0x61]), sampleSchema), /truncated/);
});

test('decodes UTF-8 strings with French accents', () => {
  const record = makeString('Élève français déjà vu');
  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'id', type: 'string' }],
  };
  assert.deepEqual(decodeRecord(record, schema), { id: 'Élève français déjà vu' });
});

test('falls back to Windows-1252 for legacy accented LabVIEW strings', () => {
  const text = Buffer.from([0xc9, 0x6c, 0xe8, 0x76, 0x65, 0x20, 0x80]);
  const record = Buffer.alloc(4 + text.length);
  record.writeUInt32BE(text.length, 0);
  text.copy(record, 4);
  const schema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'id', type: 'string' }],
  };
  assert.deepEqual(decodeRecord(record, schema), { id: 'Élève €' });
});
