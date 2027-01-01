const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const vscode = require('vscode');
const { openDatalog, readPage, validateSchema } = require('./datalog');
const { compileQuery, listFields } = require('./search');
const { createEvaluator } = require('./searchWorker');
const { writeCsv } = require('./csvExport');
const { writeXlsx } = require('./xlsxExport');

let output;

const EXPORT_PAGE_SIZE = 10_000;
const SEARCH_PAGE_SIZE = 1_000;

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
  const mainViewerPanel = panel;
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
          <button id="search-file" type="button" disabled>Search</button>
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
  const activeSearchReads = new Set();
  let disposed = false;
  let loadingFile = false;
  let exporting = false;
  let searchPanel;
  let searchSession;
  let activeSearch;
  let nextSearchId = 1;

  function cancelActiveSearch(run = activeSearch) {
    if (!run || run.cancelled) {
      return;
    }
    run.cancelled = true;
    run.worker?.terminate().catch((error) => output.appendLine(error.message));
  }

  function closeSearchPanel() {
    const panelToClose = searchPanel;
    searchPanel = undefined;
    if (searchSession) {
      searchSession.state = 'disposed';
    }
    searchSession = undefined;
    cancelActiveSearch();
    panelToClose?.dispose();
  }

  function postSearchMessage(panel, message) {
    if (!disposed && searchPanel === panel) {
      panel.webview.postMessage(message);
    }
  }

  function setSearchSchema(schema, revision) {
    if (!searchSession || !searchPanel) {
      return;
    }
    if (activeSearch && activeSearch.schemaRevision !== revision) {
      cancelActiveSearch();
      searchSession.state = 'canceled';
    } else {
      searchSession.state = 'idle';
      searchSession.activeSearchId = undefined;
    }
    searchSession.schema = schema;
    searchSession.schemaRevision = revision;
    postSearchMessage(searchPanel, {
      type: 'searchSchemaChanged',
      schema,
      fields: listFields(schema),
      schemaRevision: revision,
    });
  }

  function createSearchPanel(schema, revision) {
    const panel = vscode.window.createWebviewPanel(
      'datalogReader.search',
      `Search: ${path.basename(fileUri.fsPath)}`,
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')],
      },
    );
    const scriptUri = panel.webview.asWebviewUri(
      vscode.Uri.joinPath(context.extensionUri, 'media', 'search.js'),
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
  <title>Search Datalog Records</title>
</head>
<body>
  <header>
    <h1>Search occurrences</h1>
    <p id="search-file-name" role="status"></p>
  </header>
  <main>
    <section aria-labelledby="search-filters-title">
      <div class="section-heading">
        <div>
          <h2 id="search-filters-title">Filters</h2>
          <p>Search every record in the loaded file.</p>
        </div>
      </div>
      <div id="search-filters"></div>
      <div class="actions">
        <button id="add-filter" type="button">Add filter</button>
        <button id="run-search" type="button">Search</button>
        <button id="cancel-search" class="cancel" type="button" disabled>Cancel search</button>
        <span id="search-status" role="status" aria-live="polite"></span>
      </div>
    </section>
    <section aria-labelledby="search-results-title">
      <div class="section-heading">
        <div>
          <h2 id="search-results-title">Results</h2>
          <p id="results-status" role="status" aria-live="polite">Add a filter and select Search.</p>
        </div>
      </div>
      <div id="search-results" class="table-container"></div>
    </section>
  </main>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;

    searchPanel = panel;
    searchSession = {
      ownerPanel: mainViewerPanel,
      fileIdentity: fileUri.fsPath,
      schemaRevision: revision,
      activeSearchId: undefined,
      state: 'idle',
      schema,
    };

    panel.webview.onDidReceiveMessage(async (message) => {
      try {
        if (searchPanel !== panel || !searchSession) {
          return;
        }
        if (!message || typeof message !== 'object' || Array.isArray(message)) {
          throw new Error('The search message is invalid.');
        }
        if (message.type === 'ready') {
          postSearchMessage(panel, {
            type: 'searchInit',
            fileName: path.basename(fileUri.fsPath),
            recordCount: datalog.header.recordCount,
            schema: searchSession.schema,
            fields: listFields(searchSession.schema),
            schemaRevision: searchSession.schemaRevision,
          });
        } else if (message.type === 'startSearch') {
          await runSearch(panel, message);
        } else if (message.type === 'cancelSearch') {
          const run = activeSearch;
          if (run && message.searchId === run.searchId) {
            cancelActiveSearch(run);
            searchSession.state = 'canceled';
          }
        }
      } catch (error) {
        if (
          message?.type === 'startSearch'
          && searchSession
          && searchPanel === panel
          && message.schemaRevision === searchSession.schemaRevision
        ) {
          searchSession.state = 'failed';
        }
        reportError(panel, error, 'searchError', {
          searchId: message?.searchId,
          schemaRevision: message?.schemaRevision,
        });
      }
    });

    panel.onDidDispose(() => {
      if (searchPanel === panel) {
        searchPanel = undefined;
        if (searchSession) {
          searchSession.state = 'disposed';
        }
        searchSession = undefined;
        cancelActiveSearch();
      }
    });
    return panel;
  }

  function openSearchPanel(schema, revision) {
    if (!datalog || !fileUri || loadingFile) {
      throw new Error('Load a Datalog file before opening Search.');
    }
    if (!Number.isSafeInteger(revision) || revision !== schemaRevision) {
      throw new Error('The active record type changed. Try opening Search again.');
    }
    const validatedSchema = validateSchema(schema);
    if (searchPanel && searchSession?.fileIdentity === fileUri.fsPath) {
      searchPanel.reveal(vscode.ViewColumn.Beside, true);
      if (searchSession.schemaRevision !== revision) {
        setSearchSchema(validatedSchema, revision);
      }
      return;
    }
    closeSearchPanel();
    createSearchPanel(validatedSchema, revision);
  }

  async function runSearch(panel, message) {
    const session = searchSession;
    if (
      !session
      || searchPanel !== panel
      || !datalog
      || message.schemaRevision !== schemaRevision
      || message.schemaRevision !== session.schemaRevision
    ) {
      throw new Error('The loaded file or record type changed. Reopen Search and try again.');
    }
    if (!Number.isSafeInteger(message.searchId) || message.searchId < 1) {
      throw new Error('The search request identifier is invalid.');
    }
    compileQuery(message.filters, session.schema);
    cancelActiveSearch();

    const sourceDatalog = datalog;
    const run = {
      searchId: message.searchId,
      schemaRevision: session.schemaRevision,
      schema: session.schema,
      cancelled: false,
      worker: undefined,
    };
    activeSearch = run;
    session.activeSearchId = run.searchId;
    session.state = 'running';
    postSearchMessage(panel, {
      type: 'searchStarted',
      searchId: run.searchId,
      schemaRevision: run.schemaRevision,
      recordCount: sourceDatalog.header.recordCount,
    });

    try {
      run.worker = createEvaluator(message.filters, run.schema);
      await run.worker.ready;
      let startRecord = 0;
      let matchCount = 0;
      while (startRecord < sourceDatalog.header.recordCount) {
        if (run.cancelled || activeSearch !== run || datalog !== sourceDatalog) {
          break;
        }
        const pageRead = readPage(
          sourceDatalog.handle,
          sourceDatalog.fileSize,
          sourceDatalog.header,
          run.schema,
          startRecord,
          SEARCH_PAGE_SIZE,
        );
        activeSearchReads.add(pageRead);
        let page;
        try {
          page = await pageRead;
        } finally {
          activeSearchReads.delete(pageRead);
        }
        if (run.cancelled || activeSearch !== run || datalog !== sourceDatalog) {
          break;
        }
        if (page.rows.length === 0) {
          throw new Error('The Datalog reader returned an empty page before reaching the end of the file.');
        }
        const matches = await run.worker.evaluateBatch(page.rows, startRecord);
        if (run.cancelled || activeSearch !== run || datalog !== sourceDatalog) {
          break;
        }
        matchCount += matches.length;
        if (matches.length > 0) {
          postSearchMessage(panel, {
            type: 'searchResults',
            searchId: run.searchId,
            schemaRevision: run.schemaRevision,
            matches,
          });
        }
        startRecord += page.rows.length;
        postSearchMessage(panel, {
          type: 'searchProgress',
          searchId: run.searchId,
          schemaRevision: run.schemaRevision,
          recordsChecked: startRecord,
          recordCount: sourceDatalog.header.recordCount,
          matchCount,
        });
      }
      if (run.cancelled) {
        if (session.state !== 'disposed') {
          session.state = 'canceled';
        }
        postSearchMessage(panel, {
          type: 'searchCanceled',
          searchId: run.searchId,
          schemaRevision: run.schemaRevision,
        });
      } else {
        session.state = 'completed';
        postSearchMessage(panel, {
          type: 'searchCompleted',
          searchId: run.searchId,
          schemaRevision: run.schemaRevision,
          matchCount,
        });
      }
    } catch (error) {
      if (run.cancelled) {
        if (session.state !== 'disposed') {
          session.state = 'canceled';
        }
        postSearchMessage(panel, {
          type: 'searchCanceled',
          searchId: run.searchId,
          schemaRevision: run.schemaRevision,
        });
      } else {
        session.state = 'failed';
        reportError(panel, error, 'searchError', {
          searchId: run.searchId,
          schemaRevision: run.schemaRevision,
        });
      }
    } finally {
      await run.worker?.terminate();
      if (activeSearch === run) {
        activeSearch = undefined;
        session.activeSearchId = undefined;
      }
    }
  }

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

      closeSearchPanel();
      await Promise.allSettled([...activePageReads, ...activeSearchReads]);
      if (disposed) {
        await candidate.handle.close();
        candidate = undefined;
        return;
      }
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
        const updatedSchema = validateSchema(message.schema);
        schemaRevision = message.schemaRevision;
        currentPage = undefined;
        setSearchSchema(updatedSchema, schemaRevision);
      } else if (message.type === 'openSearch') {
        openSearchPanel(message.schema, message.schemaRevision);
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
    closeSearchPanel();
    const handle = datalog?.handle;
    if (handle) {
      Promise.allSettled([...activePageReads, ...activeSearchReads])
        .then(() => handle.close())
        .catch((error) => output.appendLine(error.message));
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
