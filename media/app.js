const vscode = acquireVsCodeApi();
const integerTypes = ['i8', 'u8', 'i16', 'u16', 'i32', 'u32', 'i64', 'u64'];
const supportedTypes = [
  'cluster',
  'boolean',
  'string',
  ...integerTypes,
  'sng',
  'dbl',
  'ext',
  'enum',
  'array',
];
const arrayElementTypes = ['boolean', 'string', ...integerTypes, 'sng', 'dbl', 'ext', 'enum'];
const typeLabels = {
  cluster: 'Cluster',
  boolean: 'Boolean',
  string: 'String',
  i8: 'I8',
  u8: 'U8',
  i16: 'I16',
  u16: 'U16',
  i32: 'I32',
  u32: 'U32',
  i64: 'I64',
  u64: 'U64',
  sng: 'SGL',
  dbl: 'DBL',
  ext: 'EXT',
  enum: 'Enum',
  array: 'Array',
};
const typeTree = document.getElementById('type-tree');
const saveTypeButton = document.getElementById('save-type');
const saveStatus = document.getElementById('save-status');
const fileName = document.getElementById('file-name');
const loadFileButton = document.getElementById('load-file');
const typeSection = document.getElementById('type-section');
const dataSection = document.getElementById('data-section');
const pageStatus = document.getElementById('page-status');
const tableContainer = document.getElementById('table-container');
const message = document.getElementById('message');
const pageSizeInput = document.getElementById('page-size');
const loadPageButton = document.getElementById('load-page');
const searchButton = document.getElementById('search-file');
const previousButton = document.getElementById('previous-page');
const nextButton = document.getElementById('next-page');
const exportPageButton = document.getElementById('export-page');
const exportFileButton = document.getElementById('export-file');
const exportStatus = document.getElementById('export-status');
const exportLayoutDialog = document.getElementById('export-layout-dialog');
const cancelExportLayoutButton = document.getElementById('cancel-export-layout');
const exportCsvButton = document.getElementById('export-csv');
const exportFlatXlsxButton = document.getElementById('export-flat-xlsx');
const exportStructuredXlsxButton = document.getElementById('export-structured-xlsx');
const csvDelimiterDialog = document.getElementById('csv-delimiter-dialog');
const csvDelimiterSelect = document.getElementById('csv-delimiter');
const customDelimiterControl = document.getElementById('custom-delimiter-control');
const customDelimiterInput = document.getElementById('custom-delimiter');
const cancelCsvDelimiterButton = document.getElementById('cancel-csv-delimiter');
const confirmCsvDelimiterButton = document.getElementById('confirm-csv-delimiter');

let schema = { name: 'Record', type: 'cluster', fields: [] };
let pageHistory = [];
let initialized = false;
let recordCount = 0;
let loadingFile = false;
const pageReadsInProgress = new Set();
let displayedPage = false;
let schemaRevision = 0;
let exporting = false;
let pendingExportKind;
let pendingExportFormat;
let messageTimeout;
let saveStatusTimeout;

function showMessage(text, isError = false) {
  clearTimeout(messageTimeout);
  message.textContent = text;
  message.className = isError ? 'error' : '';
  if (text) {
    messageTimeout = setTimeout(() => {
      message.textContent = '';
      message.className = '';
    }, 4000);
  }
}

function showTableError(text) {
  const error = document.createElement('p');
  error.className = 'table-error';
  error.setAttribute('role', 'alert');
  error.textContent = text;
  displayedPage = false;
  pageHistory = [];
  tableContainer.replaceChildren(error);
  pageStatus.className = 'error';
  pageStatus.textContent = 'Records could not be displayed.';
  pageStatus.removeAttribute('data-start-record');
  pageStatus.removeAttribute('data-page-size');
  pageStatus.removeAttribute('title');
  previousButton.disabled = true;
  nextButton.disabled = true;
  updateExportButtons();
  showMessage('');
}

function invalidateDisplayedPage() {
  schemaRevision += 1;
  displayedPage = false;
  pageHistory = [];
  tableContainer.replaceChildren();
  pageStatus.className = '';
  pageStatus.textContent = 'Record type changed. Load a page to view records.';
  pageStatus.removeAttribute('data-start-record');
  pageStatus.removeAttribute('data-page-size');
  pageStatus.removeAttribute('title');
  previousButton.disabled = true;
  nextButton.disabled = true;
  updateExportButtons();
  vscode.postMessage({ type: 'schemaChanged', schemaRevision, schema });
}

function showSaveStatus(text, isError = false) {
  clearTimeout(saveStatusTimeout);
  saveStatus.textContent = text;
  saveStatus.className = isError ? 'error' : '';
  if (text) {
    saveStatusTimeout = setTimeout(() => {
      saveStatus.textContent = '';
      saveStatus.className = '';
    }, 4000);
  }
}

function createTypeSelect(value, options) {
  const select = document.createElement('select');
  for (const option of options) {
    const element = document.createElement('option');
    element.value = option;
    element.textContent = typeLabels[option] || option;
    element.selected = option === value;
    select.append(element);
  }
  return select;
}

function addScalarConfiguration(container, node, isArrayElement = false) {
  const type = isArrayElement ? node.elementType : node.type;
  if (type === 'enum') {
    const representationKey = isArrayElement ? 'elementRepresentation' : 'representation';
    const labelsKey = isArrayElement ? 'elementLabels' : 'labels';
    node[representationKey] ||= 'u16';
    node[labelsKey] ||= [];

    const representation = createTypeSelect(node[representationKey], integerTypes);
    representation.setAttribute('aria-label', 'Enum storage representation');
    representation.addEventListener('change', () => {
      node[representationKey] = representation.value;
      invalidateDisplayedPage();
    });

    const labels = document.createElement('textarea');
    labels.rows = 2;
    labels.placeholder = 'Enum labels, one per line (optional)';
    labels.setAttribute('aria-label', 'Enum labels');
    labels.value = node[labelsKey].join('\n');
    labels.addEventListener('input', () => {
      node[labelsKey] = labels.value.split(/\r?\n/);
      invalidateDisplayedPage();
    });
    container.append(representation, labels);
  }
}

function createFieldList(fields, depth) {
  const list = document.createElement('div');
  list.className = 'field-list';

  fields.forEach((field, index) => {
    const row = document.createElement('div');
    row.className = 'field';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = field.name;
    nameInput.setAttribute('aria-label', 'Field name');
    nameInput.addEventListener('input', () => {
      field.name = nameInput.value;
      invalidateDisplayedPage();
    });

    const typeSelect = createTypeSelect(field.type, supportedTypes);
    typeSelect.addEventListener('change', () => {
      field.type = typeSelect.value;
      delete field.fields;
      delete field.elementType;
      delete field.elementFormat;
      delete field.elementRepresentation;
      delete field.elementLabels;
      delete field.representation;
      delete field.labels;
      delete field.format;
      if (field.type === 'cluster') {
        field.fields = [];
      } else if (field.type === 'array') {
        field.elementType = 'dbl';
      } else if (field.type === 'enum') {
        field.representation = 'u16';
        field.labels = [];
      }
      invalidateDisplayedPage();
      renderTypeTree();
    });

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.textContent = 'Remove';
    removeButton.className = 'secondary';
    removeButton.addEventListener('click', () => {
      fields.splice(index, 1);
      invalidateDisplayedPage();
      renderTypeTree();
    });

    row.append(nameInput, typeSelect);
    if (field.type === 'array') {
      const elementTypeSelect = createTypeSelect(field.elementType, arrayElementTypes);
      elementTypeSelect.setAttribute('aria-label', 'Array element type');
      elementTypeSelect.addEventListener('change', () => {
        field.elementType = elementTypeSelect.value;
        delete field.elementFormat;
        delete field.elementRepresentation;
        delete field.elementLabels;
        if (field.elementType === 'enum') {
          field.elementRepresentation = 'u16';
          field.elementLabels = [];
        }
        invalidateDisplayedPage();
        renderTypeTree();
      });
      row.append(elementTypeSelect);
      addScalarConfiguration(row, field, true);
    } else if (field.type !== 'cluster' && field.type !== 'string') {
      addScalarConfiguration(row, field);
    }
    row.append(removeButton);
    list.append(row);

    if (field.type === 'cluster') {
      const children = createFieldList(field.fields, depth + 1);
      list.append(children);
      if (depth < 16) {
        const addButton = document.createElement('button');
        addButton.type = 'button';
        addButton.className = 'secondary add-field';
        addButton.textContent = 'Add cluster field';
        addButton.addEventListener('click', () => {
          field.fields.push({ name: `Field ${field.fields.length + 1}`, type: 'string' });
          invalidateDisplayedPage();
          renderTypeTree();
        });
        list.append(addButton);
      }
    }
  });

  return list;
}

function renderTypeTree() {
  typeTree.replaceChildren();
  const fields = createFieldList(schema.fields, 1);
  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.textContent = 'Add field';
  addButton.addEventListener('click', () => {
    schema.fields.push({ name: `Field ${schema.fields.length + 1}`, type: 'string' });
    invalidateDisplayedPage();
    renderTypeTree();
  });
  typeTree.append(fields, addButton);
  updateExportButtons();
}

function updateExportButtons() {
  loadFileButton.disabled = loadingFile || pageReadsInProgress.size > 0 || exporting;
  saveTypeButton.disabled = !initialized || loadingFile;
  loadPageButton.disabled = !initialized || recordCount === 0 || loadingFile;
  searchButton.disabled = !initialized || loadingFile || schema.fields.length === 0;
  exportPageButton.disabled = !displayedPage || exporting || loadingFile;
  exportFileButton.disabled = !initialized || schema.fields.length === 0 || exporting || loadingFile;
}

function flattenColumns(fields, prefix = [], parentName = '') {
  const columns = [];
  for (const field of fields) {
    const name = parentName ? `${parentName}.${field.name}` : field.name;
    const path = [...prefix, field.name];
    if (field.type === 'cluster') {
      columns.push(...flattenColumns(field.fields, path, name));
    } else {
      columns.push({ name, path });
    }
  }
  return columns;
}

function valueAtPath(row, path) {
  return path.reduce((value, key) => value && value[key], row);
}

function formatValue(value) {
  if (Array.isArray(value)) {
    const preview = value.slice(0, 6)
      .map(formatScalar)
      .join(', ');
    return `[${value.length}] ${preview}${value.length > 6 ? ', …' : ''}`;
  }
  return formatScalar(value);
}

function formatScalar(value) {
  if (value && typeof value === 'object' && 'enumValue' in value) {
    const rawValue = String(value.enumValue);
    return value.label === null ? rawValue : `${value.label} (${rawValue})`;
  }
  if (typeof value === 'string') {
    return value;
  }
  return value === null || value === undefined ? '' : String(value);
}

function renderPage(page) {
  const columns = flattenColumns(page.schema.fields);
  if (columns.length === 0) {
    throw new Error('Add at least one field to the cluster before loading records.');
  }

  const table = document.createElement('table');
  const head = document.createElement('thead');
  const headerRow = document.createElement('tr');
  const recordHeader = document.createElement('th');
  recordHeader.textContent = '#';
  headerRow.append(recordHeader);
  for (const column of columns) {
    const cell = document.createElement('th');
    cell.textContent = column.name;
    headerRow.append(cell);
  }
  head.append(headerRow);
  table.append(head);

  const body = document.createElement('tbody');
  page.rows.forEach((row, rowIndex) => {
    const tableRow = document.createElement('tr');
    const numberCell = document.createElement('th');
    numberCell.textContent = String(page.startRecord + rowIndex + 1);
    tableRow.append(numberCell);
    for (const column of columns) {
      const cell = document.createElement('td');
      const value = valueAtPath(row, column.path);
      cell.textContent = formatValue(value);
      if (Array.isArray(value)) {
        cell.title = JSON.stringify(value);
      }
      tableRow.append(cell);
    }
    body.append(tableRow);
  });
  table.append(body);
  tableContainer.replaceChildren(table);
  pageStatus.className = '';
  pageStatus.textContent = `Records ${page.startRecord + 1}–${page.startRecord + page.rows.length} of ${page.recordCount}`;
  previousButton.disabled = !page.hasPrevious;
  nextButton.disabled = !page.hasNext;
  showMessage('');
}

loadPageButton.addEventListener('click', () => {
  pageHistory = [];
  requestPage(0);
});

loadFileButton.addEventListener('click', () => {
  vscode.postMessage({ type: 'loadDatalog' });
});

searchButton.addEventListener('click', () => {
  if (initialized && !loadingFile) {
    vscode.postMessage({ type: 'openSearch', schema, schemaRevision });
  }
});

previousButton.addEventListener('click', () => {
  const previous = pageHistory.pop();
  if (previous !== undefined) {
    requestPage(previous);
  }
});

nextButton.addEventListener('click', () => {
  const displayedStart = Number(pageStatus.dataset.startRecord || 0);
  pageHistory.push(displayedStart);
  requestPage(displayedStart + Number(pageStatus.dataset.pageSize || 50));
});

function requestPage(startRecord) {
  if (!initialized || recordCount === 0) {
    return;
  }
  if (!pageSizeInput.reportValidity()) {
    return;
  }
  displayedPage = false;
  updateExportButtons();
  vscode.postMessage({
    type: 'loadPage',
    schema,
    schemaRevision,
    startRecord,
    pageSize: Number(pageSizeInput.value),
  });
}

exportPageButton.addEventListener('click', () => {
  chooseExportLayout('page');
});

exportFileButton.addEventListener('click', () => {
  chooseExportLayout('file');
});

function chooseExportLayout(kind) {
  if (exporting || pendingExportKind) {
    return;
  }
  pendingExportKind = kind;
  exportLayoutDialog.showModal();
}

function startExport(format) {
  const kind = pendingExportKind;
  if (!kind) {
    return;
  }
  exportLayoutDialog.close();
  if (format === 'csv') {
    pendingExportFormat = format;
    csvDelimiterSelect.value = 'tab';
    customDelimiterInput.value = '';
    updateCustomDelimiter();
    csvDelimiterDialog.showModal();
    return;
  }
  pendingExportKind = undefined;
  pendingExportFormat = undefined;
  beginExport(kind, format);
}

function beginExport(kind, format, delimiter) {
  exporting = true;
  exportStatus.textContent = kind === 'page'
    ? 'Preparing page export…'
    : 'Preparing file export…';
  exportStatus.className = '';
  updateExportButtons();
  vscode.postMessage(kind === 'page'
    ? { type: 'exportPage', format, delimiter }
    : { type: 'exportFile', schema, format, delimiter });
}

cancelExportLayoutButton.addEventListener('click', () => {
  cancelExportSelection();
  exportLayoutDialog.close();
});

function cancelExportSelection() {
  pendingExportKind = undefined;
  pendingExportFormat = undefined;
}

exportCsvButton.addEventListener('click', () => startExport('csv'));
exportFlatXlsxButton.addEventListener('click', () => startExport('flat-xlsx'));
exportStructuredXlsxButton.addEventListener('click', () => startExport('structured-xlsx'));
exportLayoutDialog.addEventListener('cancel', cancelExportSelection);

function updateCustomDelimiter() {
  const isCustom = csvDelimiterSelect.value === 'other';
  customDelimiterControl.hidden = !isCustom;
  customDelimiterInput.disabled = !isCustom;
  customDelimiterInput.required = isCustom;
  customDelimiterInput.setCustomValidity('');
}

csvDelimiterSelect.addEventListener('change', updateCustomDelimiter);
cancelCsvDelimiterButton.addEventListener('click', () => {
  cancelExportSelection();
  csvDelimiterDialog.close();
});
csvDelimiterDialog.addEventListener('cancel', cancelExportSelection);
confirmCsvDelimiterButton.addEventListener('click', () => {
  const kind = pendingExportKind;
  const format = pendingExportFormat;
  if (!kind || format !== 'csv') {
    return;
  }

  const delimiter = csvDelimiterSelect.value === 'other'
    ? customDelimiterInput.value
    : csvDelimiterSelect.value === 'tab'
      ? '\t'
      : csvDelimiterSelect.value;
  const invalidDelimiter = Array.from(delimiter).length !== 1
    || delimiter === '"'
    || delimiter === '\r'
    || delimiter === '\n';
  customDelimiterInput.setCustomValidity(
    invalidDelimiter
      ? 'Enter exactly one character other than a quote or line break.'
      : '',
  );
  if (csvDelimiterSelect.value === 'other' && !customDelimiterInput.reportValidity()) {
    return;
  }

  pendingExportKind = undefined;
  pendingExportFormat = undefined;
  csvDelimiterDialog.close();
  beginExport(kind, format, delimiter);
});

saveTypeButton.addEventListener('click', () => {
  showSaveStatus('');
  vscode.postMessage({ type: 'saveType', schema });
});

window.addEventListener('message', (event) => {
  const data = event.data;
  if (data.type === 'fileLoading') {
    loadingFile = true;
    loadFileButton.disabled = true;
    typeSection.inert = true;
    dataSection.inert = true;
    updateExportButtons();
    return;
  }
  if (data.type === 'fileLoadFinished') {
    loadingFile = false;
    typeSection.inert = false;
    dataSection.inert = false;
    updateExportButtons();
    return;
  }
  if (data.type === 'pageReadStarted') {
    if (!Number.isSafeInteger(data.pageReadId)) {
      showMessage('The page read status is invalid.', true);
      return;
    }
    pageReadsInProgress.add(data.pageReadId);
    updateExportButtons();
    return;
  }
  if (data.type === 'pageReadFinished') {
    if (!Number.isSafeInteger(data.pageReadId) || !pageReadsInProgress.delete(data.pageReadId)) {
      showMessage('The page read status is invalid.', true);
      return;
    }
    updateExportButtons();
    return;
  }
  if (data.type === 'init') {
    initialized = true;
    recordCount = data.recordCount;
    schemaRevision = data.schemaRevision;
    typeSection.hidden = false;
    dataSection.hidden = false;
    fileName.textContent = `${data.fileName} · ${data.recordCount} records · type: ${data.typeFile}`;
    schema = data.schema;
    displayedPage = false;
    pageHistory = [];
    tableContainer.replaceChildren();
    pageStatus.className = '';
    pageStatus.removeAttribute('data-start-record');
    pageStatus.removeAttribute('data-page-size');
    pageStatus.removeAttribute('title');
    showMessage('');
    showSaveStatus('');
    exportStatus.textContent = '';
    exportStatus.className = '';
    renderTypeTree();
    if (recordCount === 0) {
      pageStatus.className = 'error';
      pageStatus.textContent = 'No records in this file.';
    } else if (data.schemaSource === 'metadata') {
      pageStatus.textContent = 'Record type suggested from file metadata. Review or edit it, then load a page.';
    } else if (data.schemaSource === 'saved') {
      pageStatus.textContent = 'Loaded saved record type. Review or edit it, then load a page.';
    } else if (data.typeWarning) {
      pageStatus.textContent = 'Could not read the file type metadata. Define the record type manually.';
      pageStatus.title = data.typeWarning;
    } else {
      pageStatus.textContent = `${data.recordCount} records available. Define the record type, then load a page.`;
    }
    previousButton.disabled = true;
    nextButton.disabled = true;
    updateExportButtons();
    return;
  }
  if (data.type === 'page') {
    if (data.schemaRevision !== schemaRevision) {
      return;
    }
    try {
      renderPage(data);
      displayedPage = true;
      updateExportButtons();
      pageStatus.dataset.startRecord = String(data.startRecord);
      pageStatus.dataset.pageSize = String(data.rows.length);
    } catch (error) {
      showTableError(error.message);
    }
    return;
  }
  if (data.type === 'pageError') {
    if (data.schemaRevision !== schemaRevision) {
      return;
    }
    updateExportButtons();
    showTableError(data.message);
    return;
  }
  if (data.type === 'typeSaved') {
    showSaveStatus(`Saved to ${data.typeFile}.`);
    return;
  }
  if (data.type === 'saveError') {
    showSaveStatus(data.message, true);
    return;
  }
  if (data.type === 'exportStarted') {
    exporting = true;
    exportStatus.textContent = 'Exporting…';
    exportStatus.className = '';
    updateExportButtons();
    return;
  }
  if (data.type === 'exportFinished') {
    exporting = false;
    exportStatus.textContent = data.message;
    exportStatus.className = '';
    updateExportButtons();
    return;
  }
  if (data.type === 'exportError') {
    exporting = false;
    exportStatus.textContent = data.message;
    exportStatus.className = 'error';
    updateExportButtons();
    return;
  }
  if (data.type === 'loadFileError') {
    showMessage(data.message, true);
    return;
  }
  if (data.type === 'error') {
    updateExportButtons();
    showTableError(data.message);
  }
});

renderTypeTree();
vscode.postMessage({ type: 'ready' });
