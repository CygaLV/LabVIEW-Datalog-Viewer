const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const vscode = require('vscode');
const { openDatalog, readPage, validateSchema } = require('./datalog');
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

function reportError(panel, error, messageType = 'error') {
  const message = error instanceof Error ? error.message : String(error);
  output.appendLine(message);
  panel.webview.postMessage({ type: messageType, message });
}

function createPanel(context, fileUri) {
  const panel = vscode.window.createWebviewPanel(
    'datalogReader.viewer',
    `Datalog: ${path.basename(fileUri.fsPath)}`,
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
    <p id="file-name"></p>
  </header>
  <main>
    <section class="type-section">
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
    <section class="data-section">
      <div class="section-heading">
        <div>
          <h2>Records</h2>
          <p id="page-status">Choose the record type, then load a page.</p>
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
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;

  let datalog;
  let currentPage;
  let disposed = false;
  let initializing = false;
  let exporting = false;

  async function exportRecords(kind, requestedSchema) {
    if (!datalog) {
      throw new Error('The Datalog file is not ready yet.');
    }
    if (exporting) {
      throw new Error('An export is already in progress.');
    }
    if (kind === 'page' && !currentPage) {
      throw new Error('Load a page before exporting it.');
    }

    const pageToExport = kind === 'page' ? currentPage : undefined;
    const schema = validateSchema(kind === 'page' ? pageToExport.schema : requestedSchema);
    const recordStart = kind === 'page' ? pageToExport.startRecord : 0;
    const expectedRows = kind === 'page' ? pageToExport.rows.length : datalog.header.recordCount;
    exporting = true;
    try {
      const stem = path.basename(fileUri.fsPath, path.extname(fileUri.fsPath));
      const defaultName = kind === 'page'
        ? `${stem}-page-${recordStart + 1}-${recordStart + expectedRows}.xlsx`
        : `${stem}.xlsx`;
      const destination = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(path.join(path.dirname(fileUri.fsPath), defaultName)),
        filters: { 'Excel Workbook': ['xlsx'] },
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
        title: kind === 'page' ? 'Exporting page to Excel' : 'Exporting Datalog file to Excel',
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

        await writeXlsx(destination.fsPath, schema, pages(), expectedRows);
      });
      panel.webview.postMessage({
        type: 'exportFinished',
        message: `Exported to ${path.basename(destination.fsPath)}.`,
      });
    } finally {
      exporting = false;
    }
  }

  async function initialize() {
    if (initializing) {
      return;
    }
    initializing = true;
    datalog = await openDatalog(fileUri.fsPath);
    if (disposed) {
      await datalog.handle.close();
      datalog = undefined;
      return;
    }
    const loadedType = await loadSchema(fileUri.fsPath, datalog.suggestedSchema);
    panel.webview.postMessage({
      type: 'init',
      fileName: path.basename(fileUri.fsPath),
      recordCount: datalog.header.recordCount,
      schema: loadedType.schema,
      schemaSource: loadedType.source,
      typeWarning: loadedType.source === 'manual' ? datalog.typeWarning : undefined,
      typeFile: path.basename(sidecarPath(fileUri.fsPath)),
    });
  }

  panel.webview.onDidReceiveMessage(async (message) => {
    try {
      if (message.type === 'ready') {
        await initialize();
      } else if (message.type === 'saveType') {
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
      } else if (message.type === 'loadPage') {
        if (!datalog) {
          throw new Error('The Datalog file is not ready yet.');
        }
        currentPage = undefined;
        const validated = validateSchema(message.schema);
        const page = await readPage(
          datalog.handle,
          datalog.fileSize,
          datalog.header,
          validated,
          message.startRecord,
          message.pageSize,
        );
        currentPage = { ...page, schema: validated };
        panel.webview.postMessage({ type: 'page', schema: validated, ...page });
      } else if (message.type === 'exportPage') {
        await exportRecords('page');
      } else if (message.type === 'exportFile') {
        await exportRecords('file', message.schema);
      }
    } catch (error) {
      const messageType = message.type === 'saveType'
        ? 'saveError'
        : message.type.startsWith('export')
          ? 'exportError'
          : 'error';
      reportError(panel, error, messageType);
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
  const [fileUri] = await vscode.window.showOpenDialog({
    canSelectFiles: true,
    canSelectFolders: false,
    canSelectMany: false,
    openLabel: 'Open Datalog',
    filters: { 'LabVIEW Datalog': ['dat'] },
  }) || [];

  if (!fileUri) {
    return;
  }
  if (fileUri.scheme !== 'file') {
    vscode.window.showErrorMessage('LabVIEW Datalog Viewer currently supports local files only.');
    return;
  }
  createPanel(context, fileUri);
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
