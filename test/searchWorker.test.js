const assert = require('node:assert/strict');
const test = require('node:test');
const { createEvaluator } = require('../src/searchWorker');

const schema = {
  name: 'Record',
  type: 'cluster',
  fields: [{ name: 'name', type: 'string' }],
};

test('evaluates a batch in source order and returns original record numbers', async (t) => {
  const evaluator = createEvaluator([{
    fieldPath: ['name'],
    comparison: 'equal',
    value: 'hit',
  }], schema);
  t.after(() => evaluator.terminate());
  await evaluator.ready;

  const matches = await evaluator.evaluateBatch([
    { name: 'hit one' },
    { name: 'miss' },
    { name: 'hit two' },
  ], 40);

  assert.deepEqual(matches, [
    { recordNumber: 41, values: { name: 'hit one' } },
    { recordNumber: 43, values: { name: 'hit two' } },
  ]);
});

test('evaluates AND-before-OR filter groups inside the worker', async (t) => {
  const querySchema = {
    name: 'Record',
    type: 'cluster',
    fields: [
      { name: 'a', type: 'boolean' },
      { name: 'b', type: 'boolean' },
      { name: 'c', type: 'boolean' },
    ],
  };
  const evaluator = createEvaluator([
    { fieldPath: ['a'], comparison: 'equal', value: true },
    { fieldPath: ['b'], comparison: 'equal', value: true, joinWithPrevious: 'or' },
    { fieldPath: ['c'], comparison: 'equal', value: true, joinWithPrevious: 'and' },
  ], querySchema);
  t.after(() => evaluator.terminate());
  await evaluator.ready;

  const matches = await evaluator.evaluateBatch([
    { a: true, b: false, c: false },
    { a: false, b: true, c: false },
    { a: false, b: true, c: true },
  ], 0);

  assert.deepEqual(matches.map(({ recordNumber }) => recordNumber), [1, 3]);
});

test('terminates an in-progress batch when canceled', async () => {
  const evaluator = createEvaluator([{
    fieldPath: ['name'],
    comparison: 'equal',
    value: 'never matches',
  }], schema);
  await evaluator.ready;

  const pendingBatch = evaluator.evaluateBatch([
    ...Array.from({ length: 10_000 }, () => ({ name: 'x'.repeat(1024) })),
  ], 0);
  const pendingRejection = assert.rejects(pendingBatch, /stopped|terminated/i);
  await evaluator.terminate();
  await pendingRejection;
});
