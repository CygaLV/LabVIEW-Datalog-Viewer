const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { compileQuery, matchesQuery } = require('./search');

if (isMainThread) {
  function createEvaluator(filters, schema) {
    const worker = new Worker(__filename, {
      workerData: { filters, schema },
      execArgv: [],
    });
    const pending = new Map();
    let nextBatchId = 0;
    let terminated = false;
    let readySettled = false;
    let resolveReady;
    let rejectReady;

    const ready = new Promise((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    });

    worker.on('message', (message) => {
      if (message.type === 'ready') {
        readySettled = true;
        resolveReady();
        return;
      }
      if (message.type === 'initError') {
        readySettled = true;
        rejectReady(new Error(message.error));
        return;
      }
      const request = pending.get(message.batchId);
      if (!request) {
        return;
      }
      pending.delete(message.batchId);
      if (message.error) {
        request.reject(new Error(message.error));
      } else {
        request.resolve(message.matches);
      }
    });

    worker.on('error', (error) => {
      if (!readySettled) {
        readySettled = true;
        rejectReady(error);
      }
      for (const request of pending.values()) {
        request.reject(error);
      }
      pending.clear();
    });

    worker.on('exit', (code) => {
      const error = new Error(
        terminated ? 'Search evaluator terminated before completing the batch.' : `Search evaluator stopped with code ${code}.`,
      );
      if (!readySettled) {
        readySettled = true;
        rejectReady(error);
      }
      for (const request of pending.values()) {
        request.reject(error);
      }
      pending.clear();
    });

    return {
      ready,
      evaluateBatch(rows, startRecord) {
        if (terminated) {
          return Promise.reject(new Error('The search evaluator has been terminated.'));
        }
        const batchId = nextBatchId;
        nextBatchId += 1;
        const result = new Promise((resolve, reject) => {
          pending.set(batchId, { resolve, reject });
        });
        worker.postMessage({ type: 'evaluate', batchId, rows, startRecord });
        return result;
      },
      terminate() {
        if (terminated) {
          return Promise.resolve();
        }
        terminated = true;
        return worker.terminate();
      },
    };
  }

  module.exports = { createEvaluator };
} else {
  let compiledFilters;
  try {
    compiledFilters = compileQuery(workerData.filters, workerData.schema);
    parentPort.postMessage({ type: 'ready' });
  } catch (error) {
    parentPort.postMessage({ type: 'initError', error: error.message });
  }

  parentPort.on('message', (message) => {
    if (message.type !== 'evaluate' || !compiledFilters) {
      return;
    }
    try {
      const matches = [];
      message.rows.forEach((values, index) => {
        if (matchesQuery(values, compiledFilters)) {
          matches.push({
            recordNumber: message.startRecord + index + 1,
            values,
          });
        }
      });
      parentPort.postMessage({ batchId: message.batchId, matches });
    } catch (error) {
      parentPort.postMessage({ batchId: message.batchId, error: error.message });
    }
  });
}
