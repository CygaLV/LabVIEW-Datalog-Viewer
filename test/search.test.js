const assert = require('node:assert/strict');
const test = require('node:test');
const {
  compileFilter,
  compileQuery,
  listFields,
  matchesFilter,
  matchesQuery,
  resolveField,
} = require('../src/search');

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
        { name: 'status', type: 'enum', representation: 'u16', labels: ['Ready', 'Busy'] },
      ],
    },
    { name: 'readings', type: 'array', elementType: 'dbl' },
  ],
};

test('lists displayed scalar and array leaves with flat names and schema paths', () => {
  assert.deepEqual(listFields(schema), [
    { name: 'id', path: ['id'], type: 'string' },
    { name: 'details.enabled', path: ['details', 'enabled'], type: 'boolean' },
    {
      name: 'details.status',
      path: ['details', 'status'],
      type: 'enum',
      representation: 'u16',
      labels: ['Ready', 'Busy'],
    },
    { name: 'readings', path: ['readings'], type: 'array', elementType: 'dbl' },
  ]);
});

test('resolves a valid leaf field path and rejects unknown or cluster paths', () => {
  assert.deepEqual(resolveField(schema, ['details', 'enabled']), {
    name: 'enabled',
    type: 'boolean',
  });
  assert.throws(() => resolveField(schema, ['details', 'missing']), /does not exist/);
  assert.throws(() => resolveField(schema, ['details']), /must identify a displayed field/);
});

test('compares numeric values and preserves exact 64-bit integer precision', () => {
  const numericSchema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'value', type: 'i64' }],
  };
  const equal = compileFilter({
    fieldPath: ['value'],
    comparison: 'equal',
    value: '9007199254740993',
  }, numericSchema);
  const greater = compileFilter({
    fieldPath: ['value'],
    comparison: 'greaterThan',
    value: '9007199254740992',
  }, numericSchema);
  const lower = compileFilter({
    fieldPath: ['value'],
    comparison: 'lessThan',
    value: '9007199254740994',
  }, numericSchema);

  assert.equal(matchesFilter({ value: '9007199254740993' }, equal), true);
  assert.equal(matchesFilter({ value: '9007199254740992' }, equal), false);
  assert.equal(matchesFilter({ value: '9007199254740993' }, greater), true);
  assert.equal(matchesFilter({ value: '9007199254740993' }, lower), true);
});

test('compares EXT decimal strings without binary64 rounding and treats NaN as unordered', () => {
  const extSchema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'value', type: 'ext' }],
  };
  const filter = compileFilter({
    fieldPath: ['value'],
    comparison: 'lessThan',
    value: '1.0000000000000000000000000001',
  }, extSchema);
  const infinityFilter = compileFilter({
    fieldPath: ['value'],
    comparison: 'equal',
    value: 'Infinity',
  }, extSchema);

  assert.equal(matchesFilter({ value: '1' }, filter), true);
  assert.equal(matchesFilter({ value: '1.0000000000000000000000000002' }, filter), false);
  assert.equal(matchesFilter({ value: 'NaN' }, filter), false);
  assert.equal(matchesFilter({ value: 'Infinity' }, infinityFilter), true);
});

test('matches case-sensitive regular expressions anywhere in string fields', () => {
  const stringSchema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'name', type: 'string' }],
  };
  const filter = compileFilter({
    fieldPath: ['name'],
    comparison: 'equal',
    value: 'CAT',
  }, stringSchema);

  assert.equal(matchesFilter({ name: 'wild CAT here' }, filter), true);
  assert.equal(matchesFilter({ name: 'wild cat here' }, filter), false);
  assert.throws(() => compileFilter({
    fieldPath: ['name'],
    comparison: 'equal',
    value: '[',
  }, stringSchema), /regular expression/i);
});

test('matches Between bounds with independent inclusive and exclusive endpoints', () => {
  const numericSchema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'value', type: 'i32' }],
  };
  const inclusive = compileFilter({
    fieldPath: ['value'],
    comparison: 'between',
    value: '10',
    upperValue: '20',
    includeLower: true,
    includeUpper: true,
  }, numericSchema);
  const exclusive = compileFilter({
    fieldPath: ['value'],
    comparison: 'between',
    value: '10',
    upperValue: '20',
    includeLower: false,
    includeUpper: false,
  }, numericSchema);

  assert.equal(matchesFilter({ value: 10 }, inclusive), true);
  assert.equal(matchesFilter({ value: 20 }, inclusive), true);
  assert.equal(matchesFilter({ value: 10 }, exclusive), false);
  assert.equal(matchesFilter({ value: 15 }, exclusive), true);
  assert.throws(() => compileFilter({
    fieldPath: ['value'],
    comparison: 'between',
    value: '20',
    upperValue: '10',
    includeLower: true,
    includeUpper: true,
  }, numericSchema), /lower Between value/);
  assert.throws(() => compileFilter({
    fieldPath: ['value'],
    comparison: 'between',
    value: '10',
    upperValue: 'not a number',
    includeLower: true,
    includeUpper: false,
  }, numericSchema), /whole number/);
  assert.throws(() => compileFilter({
    fieldPath: ['value'],
    comparison: 'between',
    value: '10',
    upperValue: '20',
    includeLower: true,
  }, numericSchema), /endpoint/);
});

test('matches array filters when any scalar element matches and excludes empty arrays', () => {
  const arraySchema = {
    name: 'Record',
    type: 'cluster',
    fields: [{ name: 'values', type: 'array', elementType: 'i64' }],
  };
  const filter = compileFilter({
    fieldPath: ['values'],
    comparison: 'greaterThan',
    value: '9007199254740992',
  }, arraySchema);

  assert.equal(matchesFilter({ values: ['1', '9007199254740993'] }, filter), true);
  assert.equal(matchesFilter({ values: ['1', '2'] }, filter), false);
  assert.equal(matchesFilter({ values: [] }, filter), false);
});

test('matches Boolean and enum values without coercion', () => {
  const filterSchema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'enabled', type: 'boolean' },
      { name: 'status', type: 'enum', representation: 'u16' },
    ],
  };
  const boolFilter = compileFilter({
    fieldPath: ['enabled'],
    comparison: 'equal',
    value: true,
  }, filterSchema);
  const enumFilter = compileFilter({
    fieldPath: ['status'],
    comparison: 'equal',
    value: '2',
  }, filterSchema);

  assert.equal(matchesFilter({ enabled: true }, boolFilter), true);
  assert.equal(matchesFilter({ enabled: 'true' }, boolFilter), false);
  assert.equal(matchesFilter({ status: { enumValue: 2, label: 'Ready' } }, enumFilter), true);
  assert.equal(matchesFilter({ status: { enumValue: 3, label: 'Ready' } }, enumFilter), false);
});

test('evaluates ordered filters with AND taking precedence over OR', () => {
  const querySchema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'a', type: 'boolean' },
      { name: 'b', type: 'boolean' },
      { name: 'c', type: 'boolean' },
    ],
  };
  const query = compileQuery([
    { fieldPath: ['a'], comparison: 'equal', value: true },
    { fieldPath: ['b'], comparison: 'equal', value: true, joinWithPrevious: 'or' },
    { fieldPath: ['c'], comparison: 'equal', value: true, joinWithPrevious: 'and' },
  ], querySchema);

  assert.equal(matchesQuery({ a: true, b: false, c: false }, query), true);
  assert.equal(matchesQuery({ a: false, b: true, c: false }, query), false);
  assert.equal(matchesQuery({ a: false, b: true, c: true }, query), true);
  assert.throws(() => compileQuery([], querySchema), /at least one filter/);
});
