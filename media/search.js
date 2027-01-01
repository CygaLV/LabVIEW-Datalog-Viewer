const vscode = acquireVsCodeApi();
const integerTypes = ['i8', 'u8', 'i16', 'u16', 'i32', 'u32', 'i64', 'u64'];
const numericTypes = [...integerTypes, 'sng', 'dbl', 'ext'];
const typeLabels = {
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
};
const fileName = document.getElementById('search-file-name');
const filtersContainer = document.getElementById('search-filters');
const addFilterButton = document.getElementById('add-filter');
const runButton = document.getElementById('run-search');
const cancelButton = document.getElementById('cancel-search');
const searchStatus = document.getElementById('search-status');
const resultsStatus = document.getElementById('results-status');
const resultsContainer = document.getElementById('search-results');

let schema;
let fields = [];
let schemaRevision;
let recordCount = 0;
let nextSearchId = 1;
let activeSearchId;
let filterModels = [];

function createSelect(options, selectedValue, label) {
  const select = document.createElement('select');
  select.setAttribute('aria-label', label);
  for (const [value, text] of options) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    option.selected = value === selectedValue;
    select.append(option);
  }
  return select;
}

function createTextInput(value, label) {
  const input = document.createElement('input');
  input.type = 'text';
  input.value = value ?? '';
  input.setAttribute('aria-label', label);
  return input;
}

function effectiveType(field) {
  return field.type === 'array' ? field.elementType : field.type;
}

function comparisonsFor(field) {
  const type = effectiveType(field);
  if (numericTypes.includes(type)) {
    return [
      ['equal', 'Equal'],
      ['greaterThan', 'Greater than'],
      ['lessThan', 'Less than'],
      ['between', 'Between'],
    ];
  }
  return [['equal', 'Equal']];
}

function defaultModel(joinWithPrevious) {
  return {
    fieldIndex: 0,
    comparison: 'equal',
    value: '',
    upperValue: '',
    includeLower: true,
    includeUpper: true,
    joinWithPrevious,
  };
}

function buildFilterRow(model, index) {
  const row = document.createElement('fieldset');
  row.className = 'search-filter';
  const legend = document.createElement('legend');
  legend.textContent = `Filter ${index + 1}`;
  row.append(legend);

  if (index > 0) {
    const join = createSelect([['and', 'AND'], ['or', 'OR']], model.joinWithPrevious, `Join before filter ${index + 1}`);
    join.addEventListener('change', () => {
      model.joinWithPrevious = join.value;
    });
    const joinLabel = document.createElement('label');
    joinLabel.className = 'search-control';
    joinLabel.append(document.createTextNode('Combine with previous '), join);
    row.append(joinLabel);
  }

  const fieldOptions = fields.map((field, fieldIndex) => [
    String(fieldIndex),
    `${field.name} (${typeLabels[effectiveType(field)] || effectiveType(field)}${field.type === 'array' ? ' array' : ''})`,
  ]);
  if (!fieldOptions.some(([value]) => Number(value) === model.fieldIndex)) {
    model.fieldIndex = 0;
  }
  const fieldSelect = createSelect(fieldOptions, String(model.fieldIndex), `Field for filter ${index + 1}`);
  fieldSelect.addEventListener('change', () => {
    model.fieldIndex = Number(fieldSelect.value);
    model.comparison = 'equal';
    model.value = '';
    model.upperValue = '';
    renderFilters();
  });
  const fieldLabel = document.createElement('label');
  fieldLabel.className = 'search-control';
  fieldLabel.append(document.createTextNode('Field '), fieldSelect);
  row.append(fieldLabel);

  const field = fields[model.fieldIndex];
  if (!field) {
    return row;
  }
  const type = effectiveType(field);
  const comparisonOptions = comparisonsFor(field);
  if (!comparisonOptions.some(([value]) => value === model.comparison)) {
    model.comparison = 'equal';
  }
  const comparisonSelect = createSelect(comparisonOptions, model.comparison, `Comparison for filter ${index + 1}`);
  comparisonSelect.addEventListener('change', () => {
    model.comparison = comparisonSelect.value;
    renderFilters();
  });
  const comparisonLabel = document.createElement('label');
  comparisonLabel.className = 'search-control';
  comparisonLabel.append(document.createTextNode('Comparison '), comparisonSelect);
  row.append(comparisonLabel);

  if (type === 'boolean') {
    const valueSelect = createSelect(
      [['true', 'true'], ['false', 'false']],
      model.value || 'true',
      `Value for filter ${index + 1}`,
    );
    valueSelect.addEventListener('change', () => {
      model.value = valueSelect.value;
    });
    model.value ||= 'true';
    const valueLabel = document.createElement('label');
    valueLabel.className = 'search-control';
    valueLabel.append(document.createTextNode('Value '), valueSelect);
    row.append(valueLabel);
  } else {
    const value = createTextInput(model.value, type === 'string'
      ? `Regular expression for filter ${index + 1}`
      : `Value for filter ${index + 1}`);
    value.placeholder = type === 'string' ? 'Case-sensitive regular expression' : 'Enter a value';
    value.addEventListener('input', () => {
      model.value = value.value;
    });
    const valueLabel = document.createElement('label');
    valueLabel.className = 'search-control';
    valueLabel.append(document.createTextNode(model.comparison === 'between' ? 'Lower value ' : 'Value '), value);
    row.append(valueLabel);
  }

  if (model.comparison === 'between') {
    const lowerChoice = createSelect(
      [['true', 'Include lower endpoint'], ['false', 'Exclude lower endpoint']],
      String(model.includeLower),
      `Lower endpoint for filter ${index + 1}`,
    );
    lowerChoice.addEventListener('change', () => {
      model.includeLower = lowerChoice.value === 'true';
    });
    const upper = createTextInput(model.upperValue, `Upper value for filter ${index + 1}`);
    upper.placeholder = 'Enter upper value';
    upper.addEventListener('input', () => {
      model.upperValue = upper.value;
    });
    const upperChoice = createSelect(
      [['true', 'Include upper endpoint'], ['false', 'Exclude upper endpoint']],
      String(model.includeUpper),
      `Upper endpoint for filter ${index + 1}`,
    );
    upperChoice.addEventListener('change', () => {
      model.includeUpper = upperChoice.value === 'true';
    });
    const lowerChoiceLabel = document.createElement('label');
    lowerChoiceLabel.className = 'search-control';
    lowerChoiceLabel.append(lowerChoice);
    const upperLabel = document.createElement('label');
    upperLabel.className = 'search-control';
    upperLabel.append(document.createTextNode('Upper value '), upper);
    const upperChoiceLabel = document.createElement('label');
    upperChoiceLabel.className = 'search-control';
    upperChoiceLabel.append(upperChoice);
    row.append(lowerChoiceLabel, upperLabel, upperChoiceLabel);
  }

  if (type === 'enum') {
    const labels = field.type === 'array' ? field.elementLabels : field.labels;
    if (Array.isArray(labels) && labels.length > 0) {
      const hint = document.createElement('p');
      hint.className = 'hint';
      hint.textContent = `Configured enum labels: ${labels.filter(Boolean).join(', ')}. Enter the raw stored integer value.`;
      row.append(hint);
    }
  }

  if (index > 0) {
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'secondary';
    removeButton.textContent = 'Remove filter';
    removeButton.addEventListener('click', () => {
      filterModels.splice(index, 1);
      renderFilters();
    });
    row.append(removeButton);
  }
  return row;
}

function renderFilters() {
  filtersContainer.replaceChildren(...filterModels.map(buildFilterRow));
}

function filtersForRequest() {
  return filterModels.map((model, index) => {
    const field = fields[model.fieldIndex];
    if (!field) {
      throw new Error(`Filter ${index + 1}: select a field.`);
    }
    const type = effectiveType(field);
    const filter = {
      fieldPath: field.path,
      fieldType: type,
      comparison: model.comparison,
      value: type === 'boolean' ? model.value === 'true' : model.value,
    };
    if (model.comparison === 'between') {
      filter.upperValue = model.upperValue;
      filter.includeLower = model.includeLower;
      filter.includeUpper = model.includeUpper;
    }
    if (index > 0) {
      filter.joinWithPrevious = model.joinWithPrevious;
    }
    return filter;
  });
}

function valueAtPath(row, path) {
  return path.reduce((value, key) => value && value[key], row);
}

function formatScalar(value) {
  if (value && typeof value === 'object' && Object.hasOwn(value, 'enumValue')) {
    const rawValue = String(value.enumValue);
    return value.label === null ? rawValue : `${value.label} (${rawValue})`;
  }
  return value === null || value === undefined ? '' : String(value);
}

function formatValue(value) {
  if (!Array.isArray(value)) {
    return formatScalar(value);
  }
  const preview = value.slice(0, 6).map(formatScalar).join(', ');
  return `[${value.length}] ${preview}${value.length > 6 ? ', ...' : ''}`;
}

function renderMatches(matches) {
  const columns = fields;
  let table = resultsContainer.querySelector('table');
  let body = table?.querySelector('tbody');
  if (!table || !body) {
    table = document.createElement('table');
    const head = document.createElement('thead');
    const headerRow = document.createElement('tr');
    const numberHeader = document.createElement('th');
    numberHeader.textContent = '#';
    headerRow.append(numberHeader);
    for (const field of columns) {
      const header = document.createElement('th');
      header.textContent = field.name;
      headerRow.append(header);
    }
    head.append(headerRow);
    table.append(head);
    body = document.createElement('tbody');
    table.append(body);
    resultsContainer.replaceChildren(table);
  }

  for (const match of matches) {
    const row = document.createElement('tr');
    const recordNumber = document.createElement('th');
    recordNumber.textContent = String(match.recordNumber);
    row.append(recordNumber);
    for (const field of columns) {
      const cell = document.createElement('td');
      const value = valueAtPath(match.values, field.path);
      cell.textContent = formatValue(value);
      row.append(cell);
    }
    body.append(row);
  }
}

function clearResults(status) {
  resultsContainer.replaceChildren();
  resultsStatus.textContent = status;
}

function setRunning(running) {
  runButton.disabled = running;
  addFilterButton.disabled = running;
  cancelButton.disabled = !running;
  for (const control of filtersContainer.querySelectorAll('input, select, button')) {
    control.disabled = running;
  }
}

function startSearch() {
  if (!schema || activeSearchId !== undefined) {
    return;
  }
  const searchId = nextSearchId;
  nextSearchId += 1;
  let filters;
  try {
    filters = filtersForRequest();
  } catch (error) {
    searchStatus.textContent = error.message;
    return;
  }
  activeSearchId = searchId;
  setRunning(true);
  searchStatus.textContent = 'Starting search...';
  clearResults('Searching the loaded file...');
  vscode.postMessage({ type: 'startSearch', searchId, schemaRevision, filters });
}

function applyMessage(message) {
  if (message.type === 'searchInit') {
    schema = message.schema;
    fields = message.fields;
    schemaRevision = message.schemaRevision;
    recordCount = message.recordCount;
    fileName.textContent = `${message.fileName} — ${recordCount} records`;
    filterModels = [defaultModel()];
    renderFilters();
    runButton.disabled = false;
    addFilterButton.disabled = false;
    return;
  }
  if (message.type === 'searchSchemaChanged') {
    schema = message.schema;
    fields = message.fields;
    schemaRevision = message.schemaRevision;
    activeSearchId = undefined;
    filterModels = [defaultModel()];
    renderFilters();
    setRunning(false);
    searchStatus.textContent = 'Record type changed. Configure the filters again.';
    clearResults('Previous results cleared because the record type changed.');
    return;
  }
  if (message.type === 'searchError' && message.searchId === undefined) {
    searchStatus.textContent = message.message;
    return;
  }
  if (message.searchId !== activeSearchId || message.schemaRevision !== schemaRevision) {
    return;
  }
  if (message.type === 'searchStarted') {
    searchStatus.textContent = 'Scanning records...';
  } else if (message.type === 'searchResults') {
    renderMatches(message.matches);
  } else if (message.type === 'searchProgress') {
    searchStatus.textContent = `Checked ${message.recordsChecked} of ${message.recordCount} records; ${message.matchCount} matches.`;
  } else if (message.type === 'searchCompleted') {
    activeSearchId = undefined;
    setRunning(false);
    if (message.matchCount === 0) {
      clearResults('No records matched this query.');
      searchStatus.textContent = 'Search complete.';
    } else {
      resultsStatus.textContent = `${message.matchCount} matching record${message.matchCount === 1 ? '' : 's'}.`;
      searchStatus.textContent = `Search complete — ${message.matchCount} matches.`;
    }
  } else if (message.type === 'searchCanceled') {
    activeSearchId = undefined;
    setRunning(false);
    searchStatus.textContent = 'Search canceled.';
    clearResults('Results cleared because the search was canceled.');
  } else if (message.type === 'searchError') {
    activeSearchId = undefined;
    setRunning(false);
    searchStatus.textContent = message.message;
    clearResults('Search failed. No results are displayed.');
  }
}

addFilterButton.addEventListener('click', () => {
  filterModels.push(defaultModel('and'));
  renderFilters();
});
runButton.addEventListener('click', startSearch);
cancelButton.addEventListener('click', () => {
  if (activeSearchId === undefined) {
    return;
  }
  vscode.postMessage({ type: 'cancelSearch', searchId: activeSearchId });
  searchStatus.textContent = 'Canceling search...';
  clearResults('Results cleared because the search was canceled.');
});
window.addEventListener('message', (event) => applyMessage(event.data));
vscode.postMessage({ type: 'ready' });
