const { validateSchema } = require('./datalog');

const INTEGER_TYPES = new Set(['i8', 'u8', 'i16', 'u16', 'i32', 'u32', 'i64', 'u64']);
const FLOAT_TYPES = new Set(['sng', 'dbl']);
const NUMBER_TYPES = new Set([...INTEGER_TYPES, ...FLOAT_TYPES, 'ext']);
const INTEGER_BOUNDS = {
  i8: [-128n, 127n],
  u8: [0n, 255n],
  i16: [-32768n, 32767n],
  u16: [0n, 65535n],
  i32: [-2147483648n, 2147483647n],
  u32: [0n, 4294967295n],
  i64: [-(1n << 63n), (1n << 63n) - 1n],
  u64: [0n, (1n << 64n) - 1n],
};

function listFields(schema) {
  validateSchema(schema);
  const fields = [];

  function visit(nodes, parentPath = []) {
    for (const node of nodes) {
      const fieldPath = [...parentPath, node.name];
      if (node.type === 'cluster') {
        visit(node.fields, fieldPath);
        continue;
      }

      const field = {
        name: fieldPath.join('.'),
        path: fieldPath,
        type: node.type,
      };
      for (const key of ['elementType', 'elementFormat', 'elementRepresentation', 'elementLabels', 'format', 'representation', 'labels']) {
        if (node[key] !== undefined) {
          field[key] = node[key];
        }
      }
      fields.push(field);
    }
  }

  visit(schema.fields);
  return fields;
}

function resolveField(schema, fieldPath) {
  validateSchema(schema);
  if (!Array.isArray(fieldPath) || fieldPath.length === 0 || fieldPath.some((part) => typeof part !== 'string')) {
    throw new Error('The field path must identify a displayed field.');
  }

  let node = schema;
  for (const segment of fieldPath) {
    const child = node.type === 'cluster'
      ? node.fields.find((field) => field.name === segment)
      : undefined;
    if (!child) {
      throw new Error(`The field "${fieldPath.join('.')}" does not exist in the active record type.`);
    }
    node = child;
  }
  if (node.type === 'cluster') {
    throw new Error('The field path must identify a displayed field.');
  }
  return node;
}

function parseInteger(type, value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error('Enter a whole number for this field.');
  }
  if (typeof value === 'number' && !Number.isSafeInteger(value)) {
    throw new Error('Enter an exact whole number for this field.');
  }
  const text = String(value).trim();
  if (!/^[+-]?\d+$/.test(text)) {
    throw new Error('Enter a whole number for this field.');
  }
  const parsed = BigInt(text);
  const [minimum, maximum] = INTEGER_BOUNDS[type];
  if (parsed < minimum || parsed > maximum) {
    throw new Error(`The value is outside the range for ${type.toUpperCase()}.`);
  }
  return parsed;
}

function parseDecimal(value) {
  const text = String(value).trim();
  if (text === 'Infinity' || text === '+Infinity') {
    return { kind: 'infinity', sign: 1 };
  }
  if (text === '-Infinity') {
    return { kind: 'infinity', sign: -1 };
  }
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(text);
  if (!match || (!match[2] && !match[3])) {
    throw new Error('Enter a valid number for this field.');
  }
  const fraction = match[3] || '';
  let digits = `${match[2]}${fraction}`.replace(/^0+/, '');
  if (!digits) {
    return { kind: 'finite', sign: 0, digits: '0', exponent: 0 };
  }
  const explicitExponent = BigInt(match[4] || '0');
  const exponent = explicitExponent - BigInt(fraction.length);
  if (exponent > 6000n || exponent < -6000n) {
    throw new Error('The EXT value is outside the supported numeric range.');
  }
  let normalizedExponent = Number(exponent);
  while (digits.endsWith('0')) {
    digits = digits.slice(0, -1);
    normalizedExponent += 1;
  }
  return {
    kind: 'finite',
    sign: match[1] === '-' ? -1 : 1,
    digits,
    exponent: normalizedExponent,
  };
}

function compareDecimals(left, right) {
  if (left.kind === 'infinity' || right.kind === 'infinity') {
    if (left.kind === right.kind) {
      return Math.sign(left.sign - right.sign);
    }
    return left.kind === 'infinity' ? left.sign : -right.sign;
  }
  if (left.sign !== right.sign) {
    return Math.sign(left.sign - right.sign);
  }
  if (left.sign === 0) {
    return 0;
  }

  const leftMagnitude = left.digits.length + left.exponent;
  const rightMagnitude = right.digits.length + right.exponent;
  let magnitudeOrder = Math.sign(leftMagnitude - rightMagnitude);
  if (magnitudeOrder === 0) {
    const length = Math.max(left.digits.length, right.digits.length);
    const leftDigits = left.digits.padEnd(length, '0');
    const rightDigits = right.digits.padEnd(length, '0');
    magnitudeOrder = leftDigits < rightDigits ? -1 : leftDigits > rightDigits ? 1 : 0;
  }
  return left.sign * magnitudeOrder;
}

function parseNumber(type, value) {
  if (type === 'ext') {
    return parseDecimal(value);
  }
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error('Enter a valid number for this field.');
  }
  const text = String(value).trim();
  if (!text) {
    throw new Error('Enter a valid number for this field.');
  }
  const parsed = Number(text);
  if (!Number.isFinite(parsed)) {
    throw new Error('Enter a finite number for this field.');
  }
  return parsed;
}

function compareNumbers(type, left, right) {
  if (INTEGER_TYPES.has(type)) {
    if (typeof left !== 'string' && typeof left !== 'number' && typeof left !== 'bigint') {
      return null;
    }
    const leftInteger = typeof left === 'bigint' ? left : parseInteger(type, String(left));
    return leftInteger < right ? -1 : leftInteger > right ? 1 : 0;
  }
  if (type === 'ext') {
    let leftDecimal;
    try {
      leftDecimal = parseDecimal(left);
    } catch {
      if (String(left) === 'NaN') {
        return null;
      }
      throw new Error(`The file contains an invalid EXT value: ${String(left)}.`);
    }
    return compareDecimals(leftDecimal, right);
  }
  if (typeof left !== 'number' || Number.isNaN(left)) {
    return null;
  }
  return left < right ? -1 : left > right ? 1 : 0;
}

function effectiveType(field) {
  return field.type === 'array' ? field.elementType : field.type;
}

function integerTypeForField(field) {
  if (field.type === 'enum') {
    return field.representation;
  }
  if (field.type === 'array' && field.elementType === 'enum') {
    return field.elementRepresentation;
  }
  return field.type === 'array' ? field.elementType : field.type;
}

function compileFilter(filter, schema) {
  if (!filter || typeof filter !== 'object' || Array.isArray(filter)) {
    throw new Error('A search filter is invalid.');
  }
  const field = resolveField(schema, filter.fieldPath);
  const type = effectiveType(field);
  const numeric = NUMBER_TYPES.has(type);
  const comparison = filter.comparison;
  if (!numeric && comparison !== 'equal') {
    throw new Error(`The ${type} field only supports Equal.`);
  }
  if (!['equal', 'greaterThan', 'lessThan', 'between'].includes(comparison)) {
    throw new Error(`The ${String(comparison)} comparison is not supported.`);
  }
  if (comparison === 'between' && !numeric) {
    throw new Error(`The ${type} field only supports Equal.`);
  }

  const compiled = {
    path: filter.fieldPath,
    type,
    isArray: field.type === 'array',
    numberType: integerTypeForField(field),
    comparison,
  };
  if (type === 'string') {
    if (typeof filter.value !== 'string' || filter.value.length === 0) {
      throw new Error('Enter a regular expression for this filter.');
    }
    try {
      compiled.value = new RegExp(filter.value);
    } catch (error) {
      throw new Error(`The regular expression is invalid: ${error.message}`);
    }
  } else if (numeric || type === 'enum') {
    const numberType = integerTypeForField(field);
    compiled.value = INTEGER_TYPES.has(numberType)
      ? parseInteger(numberType, filter.value)
      : parseNumber(numberType, filter.value);
    if (comparison === 'between') {
      compiled.upperValue = INTEGER_TYPES.has(numberType)
        ? parseInteger(numberType, filter.upperValue)
        : parseNumber(numberType, filter.upperValue);
      if (typeof filter.includeLower !== 'boolean' || typeof filter.includeUpper !== 'boolean') {
        throw new Error('Choose whether each Between endpoint is included.');
      }
      if (compareThresholds(numberType, compiled.value, compiled.upperValue) > 0) {
        throw new Error('The lower Between value must not exceed the upper value.');
      }
      compiled.includeLower = filter.includeLower;
      compiled.includeUpper = filter.includeUpper;
    }
  } else if (type === 'boolean') {
    if (typeof filter.value !== 'boolean') {
      throw new Error('Choose true or false for this Boolean filter.');
    }
    compiled.value = filter.value;
  } else {
    throw new Error(`The ${type} field is not supported by this search filter.`);
  }
  return compiled;
}

function compareThresholds(type, left, right) {
  if (INTEGER_TYPES.has(type)) {
    return left < right ? -1 : left > right ? 1 : 0;
  }
  if (type === 'ext') {
    return compareDecimals(left, right);
  }
  return left < right ? -1 : left > right ? 1 : 0;
}

function readPathValue(record, fieldPath) {
  let value = record;
  for (const segment of fieldPath) {
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, segment)) {
      return undefined;
    }
    value = value[segment];
  }
  return value;
}

function scalarMatches(actual, filter) {
  if (filter.type === 'string') {
    return typeof actual === 'string' && filter.value.test(actual);
  }
  if (filter.type === 'boolean') {
    return typeof actual === 'boolean' && actual === filter.value;
  }
  if (filter.type === 'enum') {
    if (!actual || typeof actual !== 'object' || !Object.hasOwn(actual, 'enumValue')) {
      return false;
    }
    const order = compareNumbers(filter.numberType, actual.enumValue, filter.value);
    return order === 0;
  }

  const order = compareNumbers(filter.type, actual, filter.value);
  if (order === null) {
    return false;
  }
  if (filter.comparison === 'equal') {
    return order === 0;
  }
  if (filter.comparison === 'greaterThan') {
    return order > 0;
  }
  if (filter.comparison === 'lessThan') {
    return order < 0;
  }
  const upperOrder = compareNumbers(filter.type, actual, filter.upperValue);
  return (
    (filter.includeLower ? order >= 0 : order > 0)
    && (filter.includeUpper ? upperOrder <= 0 : upperOrder < 0)
  );
}

function matchesFilter(record, filter) {
  const actual = readPathValue(record, filter.path);
  if (filter.isArray) {
    return Array.isArray(actual) && actual.some((item) => scalarMatches(item, filter));
  }
  return scalarMatches(actual, filter);
}

function compileQuery(filters, schema) {
  if (!Array.isArray(filters) || filters.length === 0) {
    throw new Error('Add at least one filter before searching.');
  }
  return filters.map((filter, index) => {
    if (index === 0 && filter?.joinWithPrevious !== undefined) {
      throw new Error('The first filter cannot have a join operator.');
    }
    if (index > 0 && !['and', 'or'].includes(filter?.joinWithPrevious)) {
      throw new Error(`Choose AND or OR for filter ${index + 1}.`);
    }
    try {
      return {
        ...compileFilter(filter, schema),
        joinWithPrevious: index === 0 ? undefined : filter.joinWithPrevious,
      };
    } catch (error) {
      throw new Error(`Filter ${index + 1}: ${error.message}`);
    }
  });
}

function matchesQuery(record, filters) {
  if (!Array.isArray(filters) || filters.length === 0) {
    throw new Error('A compiled query must contain at least one filter.');
  }
  let currentAndGroup = matchesFilter(record, filters[0]);
  let previousGroupsMatch = false;
  for (let index = 1; index < filters.length; index += 1) {
    const matches = matchesFilter(record, filters[index]);
    if (filters[index].joinWithPrevious === 'or') {
      previousGroupsMatch ||= currentAndGroup;
      currentAndGroup = matches;
    } else {
      currentAndGroup = currentAndGroup && matches;
    }
  }
  return previousGroupsMatch || currentAndGroup;
}

module.exports = {
  compileFilter,
  compileQuery,
  listFields,
  matchesFilter,
  matchesQuery,
  resolveField,
};
