const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const vscode = require('vscode');
const { openDatalog, readPage, validateSchema } = require('./datalog');
const { writeCsv } = require('./csvExport');
const { writeXlsx } = require('./xlsxExport');

let output;

const EXPORT_PAGE_SIZE = 10_000;

function sidecarPath(filePath) {
  return `${filePath}.type.json`;
}

async function loadSchema(filePath, suggestedSchema) {
  try {
    const contents = await fs.readFile(sidecarPath(filePath), 'utf8');
    return { schema: validateSchema(JSON.parse(contents)), source: 'saved' };
  } catch (error) {
    if (error.code === 'ENOENT') {
      return suggestedSchema
        ? { schema: suggestedSchema, source: 'metadata' }
        : { schema: { name: 'Record', type: 'cluster', fields: [] }, source: 'manual' };
    }
    throw new Error(`Could not read the type file: ${error.message}`);
  }
}

function reportError(panel, error, messageType = 'error', details = {}) {
  const message = error instanceof Error ? error.message : String(error);
  output.appendLine(message);
  panel.webview.postMessage({ type: messageType, message, ...details });
}

function createPanel(context) {
  const panel = vscode.window.createWebviewPanel(
    'datalogReader.viewer',
    'LabVIEW Datalog Viewer',
    vscode.ViewColumn.One,
    {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')],
    },
  );
  const scriptUri = panel.webview.asWebviewUri(
    vscode.Uri.joinPath(context.extensionUri, 'media', 'app.js'),
  );
  const styleUri = panel.webview.asWebviewUri(
    vscode.Uri.joinPath(context.extensionUri, 'media', 'styles.css'),
  );
  const nonce = crypto.randomBytes(16).toString('base64');

  panel.webview.html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${panel.webview.cspSource}; script-src 'nonce-${nonce}';">
  <link rel="stylesheet" href="${styleUri}">
  <title>LabVIEW Datalog Viewer</title>
</head>
<body>
  <header>
    <h1>LabVIEW Datalog Viewer</h1>
    <p id="file-name">No Datalog file loaded.</p>
    <button id="load-file" type="button">Load datalog file</button>
  </header>
  <main>
    <section id="type-section" class="type-section" hidden>
      <div class="section-heading">
        <div>
          <h2>Record type</h2>
          <p>Define the cluster layout used to decode each record.</p>
        </div>
      </div>
      <div id="type-tree"></div>
      <div id="type-actions">
        <button id="save-type" type="button">Save record type</button>
        <span id="save-status" role="status" aria-live="polite"></span>
      </div>
      <p class="hint">Supported types: Boolean, strings, I/U 8, 16, 32 and 64-bit, SGL, DBL, IEEE binary128 EXT and enums. Complex and fixed-point values are not supported yet.</p>
    </section>
    <section id="data-section" class="data-section" hidden>
      <div class="section-heading">
        <div>
          <h2>Records</h2>
          <p id="page-status" role="status" aria-live="polite">Choose the record type, then load a page.</p>
        </div>
        <div class="actions">
          <label class="page-size-control" for="page-size">Records per page
            <input id="page-size" type="number" min="1" max="10000" step="1" value="50">
          </label>
          <button id="load-page" type="button">Load page</button>
          <button id="previous-page" type="button" disabled>Previous</button>
          <button id="next-page" type="button" disabled>Next</button>
        </div>
      </div>
      <div id="table-container" class="table-container"></div>
      <div id="export-actions" class="actions">
        <button id="export-page" type="button" disabled>Export page</button>
        <button id="export-file" type="button" disabled>Export file</button>
        <span id="export-status" role="status" aria-live="polite"></span>
      </div>
    </section>
  </main>
  <div id="message" role="status" aria-live="polite"></div>
  <dialog id="export-layout-dialog" class="export-dialog" aria-labelledby="export-layout-title">
    <h2 id="export-layout-title">Choose export format</h2>
    <p>Flat (CSV) writes raw values without quotes or escaping. Make sure the delimiter and line breaks do not occur inside field names or values; arrays use commas between elements.</p>
    <div class="export-layout-actions">
      <button id="cancel-export-layout" class="cancel" type="button">Cancel</button>
      <div>
        <button id="export-csv" type="button">Flat (CSV)</button>
        <button id="export-flat-xlsx" type="button">Flat (XLSX)</button>
        <button id="export-structured-xlsx" type="button">Structured (XLSX)</button>
      </div>
    </div>
  </dialog>
  <dialog id="csv-delimiter-dialog" class="export-dialog" aria-labelledby="csv-delimiter-title">
    <h2 id="csv-delimiter-title">Choose CSV delimiter</h2>
    <p>Values are not quoted or escaped. If a field name or value contains this delimiter or a line break, the CSV columns or rows may not line up correctly.</p>
    <label class="delimiter-control" for="csv-delimiter">
      Delimiter
      <select id="csv-delimiter">
        <option value="tab">Tabulation</option>
        <option value=",">Comma (,)</option>
        <option value=";">Semicolon (;)</option>
        <option value="other">Other</option>
      </select>
    </label>
    <label class="delimiter-control" id="custom-delimiter-control" for="custom-delimiter" hidden>
      Custom character
      <input id="custom-delimiter" type="text" maxlength="2" autocomplete="off" disabled>
    </label>
    <p class="hint">Arrays are written as comma-separated values inside one field. Avoid comma as the delimiter if the file contains arrays. A custom delimiter must be one character other than a quote or line break.</p>
    <div class="export-layout-actions">
      <button id="cancel-csv-delimiter" class="cancel" type="button">Cancel</button>
      <button id="confirm-csv-delimiter" type="button">Export CSV</button>
    </div>
  </dialog>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;

  let fileUri;
  let datalog;
  let currentPage;
  let schemaRevision = 0;
  let nextPageReadId = 0;
  const activePageReads = new Set();
  let disposed = false;
  let loadingFile = false;
  let exporting = false;

  async function exportRecords(kind, requestedSchema, format, delimiter) {
    if (!datalog) {
      throw new Error('The Datalog file is not ready yet.');
    }
    if (loadingFile) {
      throw new Error('Wait for the Datalog file to finish loading.');
    }
    if (exporting) {
      throw new Error('An export is already in progress.');
    }
    if (kind === 'page' && !currentPage) {
      throw new Error('Load a page before exporting it.');
    }
    if (!['csv', 'flat-xlsx', 'structured-xlsx'].includes(format)) {
      throw new Error(`Unsupported export format: ${String(format)}.`);
    }

    const pageToExport = kind === 'page' ? currentPage : undefined;
    const schema = validateSchema(kind === 'page' ? pageToExport.schema : requestedSchema);
    const recordStart = kind === 'page' ? pageToExport.startRecord : 0;
    const expectedRows = kind === 'page' ? pageToExport.rows.length : datalog.header.recordCount;
    exporting = true;
    try {
      const stem = path.basename(fileUri.fsPath, path.extname(fileUri.fsPath));
      const extension = format === 'csv' ? 'csv' : 'xlsx';
      const defaultName = kind === 'page'
        ? `${stem}-page-${recordStart + 1}-${recordStart + expectedRows}.${extension}`
        : `${stem}.${extension}`;
      const destination = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(path.join(path.dirname(fileUri.fsPath), defaultName)),
        filters: format === 'csv' ? { 'CSV File': ['csv'] } : { 'Excel Workbook': ['xlsx'] },
        saveLabel: 'Export',
      });

      if (!destination) {
        panel.webview.postMessage({ type: 'exportFinished', message: 'Export cancelled.' });
        return;
      }
      if (destination.scheme !== 'file') {
        throw new Error('Excel exports can only be saved to a local file.');
      }

      panel.webview.postMessage({ type: 'exportStarted' });
      await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: kind === 'page'
          ? `Exporting page to ${extension.toUpperCase()}`
          : `Exporting Datalog file to ${extension.toUpperCase()}`,
        cancellable: false,
      }, async (progress) => {
        async function* pages() {
          if (kind === 'page') {
            yield pageToExport;
            return;
          }

          let startRecord = 0;
          while (startRecord < datalog.header.recordCount) {
            const page = await readPage(
              datalog.handle,
              datalog.fileSize,
              datalog.header,
              schema,
              startRecord,
              EXPORT_PAGE_SIZE,
            );
            if (page.rows.length === 0) {
              throw new Error('The Datalog reader returned an empty page before reaching the end of the file.');
            }
            startRecord += page.rows.length;
            progress.report({
              increment: (page.rows.length / Math.max(expectedRows, 1)) * 100,
              message: `${startRecord} / ${expectedRows} records`,
            });
            yield page;
          }
        }

        if (format === 'csv') {
          await writeCsv(destination.fsPath, schema, pages(), expectedRows, delimiter);
        } else {
          const layout = format === 'structured-xlsx' ? 'structured' : 'flat';
          await writeXlsx(destination.fsPath, schema, pages(), expectedRows, layout);
        }
      });
      panel.webview.postMessage({
        type: 'exportFinished',
        message: `Exported to ${path.basename(destination.fsPath)}.`,
      });
    } finally {
      exporting = false;
    }
  }

  async function chooseAndLoadDatalog() {
    if (loadingFile) {
      return;
    }
    if (activePageReads.size > 0) {
      throw new Error('Wait for the current page read to finish before loading another Datalog file.');
    }
    if (exporting) {
      throw new Error('Wait for the current Excel export to finish before loading another file.');
    }
    loadingFile = true;
    panel.webview.postMessage({ type: 'fileLoading' });
    let candidate;
    try {
      const [selectedFile] = await vscode.window.showOpenDialog({
        canSelectFiles: true,
        canSelectFolders: false,
        canSelectMany: false,
        openLabel: 'Load Datalog',
        filters: { 'LabVIEW Datalog': ['dat'] },
      }) || [];

      if (!selectedFile) {
        return;
      }
      if (selectedFile.scheme !== 'file') {
        throw new Error('LabVIEW Datalog Viewer currently supports local files only.');
      }

      candidate = await openDatalog(selectedFile.fsPath);
      const loadedType = await loadSchema(selectedFile.fsPath, candidate.suggestedSchema);
      if (disposed) {
        await candidate.handle.close();
        candidate = undefined;
        return;
      }

      await Promise.allSettled(activePageReads);
      const previousDatalog = datalog;
      datalog = candidate;
      candidate = undefined;
      fileUri = selectedFile;
      currentPage = undefined;
      schemaRevision += 1;
      panel.title = `Datalog: ${path.basename(fileUri.fsPath)}`;
      panel.webview.postMessage({
        type: 'init',
        schemaRevision,
        fileName: path.basename(fileUri.fsPath),
        recordCount: datalog.header.recordCount,
        schema: loadedType.schema,
        schemaSource: loadedType.source,
        typeWarning: loadedType.source === 'manual' ? datalog.typeWarning : undefined,
        typeFile: path.basename(sidecarPath(fileUri.fsPath)),
      });
      if (previousDatalog) {
        previousDatalog.handle.close().catch((error) => output.appendLine(error.message));
      }
    } finally {
      try {
        if (candidate) {
          await candidate.handle.close();
        }
      } finally {
        loadingFile = false;
        if (!disposed) {
          panel.webview.postMessage({ type: 'fileLoadFinished' });
        }
      }
    }
  }

  panel.webview.onDidReceiveMessage(async (message) => {
    let trackedPageReadId;
    try {
      if (message.type === 'loadDatalog') {
        await chooseAndLoadDatalog();
      } else if (message.type === 'saveType') {
        if (!fileUri) {
          throw new Error('Load a Datalog file before saving its record type.');
        }
        const validated = validateSchema(message.schema);
        await fs.writeFile(
          sidecarPath(fileUri.fsPath),
          `${JSON.stringify(validated, null, 2)}\n`,
          'utf8',
        );
        panel.webview.postMessage({
          type: 'typeSaved',
          typeFile: path.basename(sidecarPath(fileUri.fsPath)),
        });
      } else if (message.type === 'schemaChanged') {
        if (!Number.isSafeInteger(message.schemaRevision) || message.schemaRevision <= schemaRevision) {
          throw new Error('The record type revision is invalid.');
        }
        schemaRevision = message.schemaRevision;
        currentPage = undefined;
      } else if (message.type === 'loadPage') {
        if (!datalog || loadingFile) {
          throw new Error('The Datalog file is not ready yet.');
        }
        if (!Number.isSafeInteger(message.schemaRevision)) {
          throw new Error('The record type revision is invalid.');
        }
        if (message.schemaRevision !== schemaRevision) {
          return;
        }
        currentPage = undefined;
        const pageDatalog = datalog;
        const requestRevision = message.schemaRevision;
        const validated = validateSchema(message.schema);
        const pageRead = readPage(
          pageDatalog.handle,
          pageDatalog.fileSize,
          pageDatalog.header,
          validated,
          message.startRecord,
          message.pageSize,
        );
        activePageReads.add(pageRead);
        trackedPageReadId = nextPageReadId;
        nextPageReadId += 1;
        panel.webview.postMessage({ type: 'pageReadStarted', pageReadId: trackedPageReadId });
        try {
          const page = await pageRead;
          if (datalog !== pageDatalog || requestRevision !== schemaRevision) {
            return;
          }
          currentPage = { ...page, schema: validated };
          panel.webview.postMessage({
            type: 'page',
            schemaRevision: requestRevision,
            schema: validated,
            ...page,
          });
        } finally {
          activePageReads.delete(pageRead);
        }
      } else if (message.type === 'exportPage') {
        await exportRecords('page', undefined, message.format, message.delimiter);
      } else if (message.type === 'exportFile') {
        await exportRecords('file', message.schema, message.format, message.delimiter);
      }
    } catch (error) {
      const hasPageRevision = Number.isSafeInteger(message.schemaRevision);
      if (message.type === 'loadPage' && hasPageRevision && message.schemaRevision !== schemaRevision) {
        return;
      }
      let messageType = 'error';
      if (message.type === 'saveType') {
        messageType = 'saveError';
      } else if (message.type.startsWith('export')) {
        messageType = 'exportError';
      } else if (message.type === 'loadDatalog') {
        messageType = 'loadFileError';
      } else if (message.type === 'loadPage' && hasPageRevision) {
        messageType = 'pageError';
      }
      reportError(
        panel,
        error,
        messageType,
        message.type === 'loadPage' && hasPageRevision
          ? { schemaRevision: message.schemaRevision }
          : {},
      );
    } finally {
      if (trackedPageReadId !== undefined && !disposed) {
        panel.webview.postMessage({ type: 'pageReadFinished', pageReadId: trackedPageReadId });
      }
    }
  });

  panel.onDidDispose(() => {
    disposed = true;
    if (datalog) {
      datalog.handle.close().catch((error) => output.appendLine(error.message));
    }
  });

  return panel;
}

async function openDatalogCommand(context) {
  createPanel(context);
}

function activate(context) {
  output = vscode.window.createOutputChannel('LabVIEW Datalog Viewer');
  context.subscriptions.push(output);
  context.subscriptions.push(vscode.commands.registerCommand(
    'datalogReader.open',
    () => openDatalogCommand(context).catch((error) => {
      output.appendLine(error.stack || error.message);
      vscode.window.showErrorMessage(`Could not open the Datalog file: ${error.message}`);
    }),
  ));
}

function deactivate() {}

module.exports = { activate, deactivate };
