const fs = require('node:fs/promises');
const { parseTypeDescriptor } = require('./typeDescriptor');

const HEADER_SIZE = 16;
const MAX_TYPE_DESCRIPTOR_BYTES = 4 * 1024 * 1024;
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_RECORDS = 10_000;
const MAX_PAGE_BYTES = 8 * 1024 * 1024;
const MAX_VALUE_BYTES = 16 * 1024 * 1024;
const MAX_ARRAY_LENGTH = 1_000_000;
const MAX_SCHEMA_DEPTH = 16;
const INTEGER_TYPES = new Set(['i8', 'u8', 'i16', 'u16', 'i32', 'u32', 'i64', 'u64']);
const FLOAT_TYPES = new Set(['sng', 'dbl', 'ext']);
const SCALAR_TYPES = new Set([...INTEGER_TYPES, ...FLOAT_TYPES, 'boolean', 'string', 'enum']);
const SUPPORTED_TYPES = new Set(['cluster', 'array', ...SCALAR_TYPES]);
const UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });
const WINDOWS_1252_DECODER = new TextDecoder('windows-1252');

function decodeLabVIEWString(bytes) {
  try {
    return UTF8_DECODER.decode(bytes);
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
    return WINDOWS_1252_DECODER.decode(bytes);
  }
}

async function readExactly(handle, position, length) {
  const buffer = Buffer.alloc(length);
  let bytesRead = 0;

  while (bytesRead < length) {
    const result = await handle.read(
      buffer,
      bytesRead,
      length - bytesRead,
      position + bytesRead,
    );
    if (result.bytesRead === 0) {
      throw new Error(`Unexpected end of file at byte ${position + bytesRead}.`);
    }
    bytesRead += result.bytesRead;
  }

  return buffer;
}

function parseHeader(buffer, fileSize) {
  if (buffer.length < HEADER_SIZE) {
    throw new Error('The file is too small to contain a Datalog header.');
  }
  if (buffer.toString('ascii', 0, 4) !== 'DTLG') {
    throw new Error('This file does not have a supported LabVIEW Datalog signature (DTLG).');
  }

  const recordCount = buffer.readUInt32BE(8);
  const indexOffset = buffer.readUInt32BE(12);
  const indexEnd = indexOffset + recordCount * 4;
  const emptyIndexSentinel = recordCount === 0 && indexOffset === 0;

  if (
    !Number.isSafeInteger(indexEnd)
    || (!emptyIndexSentinel && indexOffset < HEADER_SIZE)
    || indexEnd > fileSize
  ) {
    throw new Error('The Datalog record index is outside the file bounds.');
  }

  return { recordCount, indexOffset };
}

function validateSchema(schema) {
  function validateScalar(node, type, isArrayElement = false) {
    if (type === 'enum') {
      const representation = isArrayElement ? node.elementRepresentation : node.representation;
      const labels = isArrayElement ? node.elementLabels : node.labels;
      if (!INTEGER_TYPES.has(representation)) {
        throw new Error('An enum must specify an integer storage representation.');
      }
      if (labels !== undefined && (!Array.isArray(labels) || labels.some((label) => typeof label !== 'string'))) {
        throw new Error('Enum labels must be a list of strings.');
      }
    } else if (type === 'ext') {
      const format = isArrayElement ? node.elementFormat : node.format;
      if (format !== undefined && format !== 'binary128') {
        throw new Error('Only IEEE binary128 EXT values are supported.');
      }
    }
  }

  function validateNode(node, depth, isRoot = false) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) {
      throw new Error('The data type contains an invalid node.');
    }
    if (depth > MAX_SCHEMA_DEPTH) {
      throw new Error(`The data type cannot be nested more than ${MAX_SCHEMA_DEPTH} levels.`);
    }
    if (typeof node.name !== 'string' || node.name.trim() === '') {
      throw new Error('Every data type field must have a name.');
    }
    if (!SUPPORTED_TYPES.has(node.type)) {
      throw new Error(`Unsupported data type: ${String(node.type)}.`);
    }
    if (isRoot && node.type !== 'cluster') {
      throw new Error('The root data type must be a cluster.');
    }

    if (node.type === 'cluster') {
      if (!Array.isArray(node.fields)) {
        throw new Error(`Cluster "${node.name}" must have a fields list.`);
      }
      for (const field of node.fields) {
        validateNode(field, depth + 1);
      }
    } else if (node.type === 'array') {
      if (!SCALAR_TYPES.has(node.elementType)) {
        throw new Error(`Array "${node.name}" must contain a supported scalar type.`);
      }
      validateScalar(node, node.elementType, true);
    } else {
      validateScalar(node, node.type);
    }
  }

  validateNode(schema, 0, true);
  return schema;
}

function decodeRecord(buffer, schema) {
  validateSchema(schema);
  let cursor = 0;
  const view = buffer;

  function requireBytes(length, label) {
    if (!Number.isSafeInteger(length) || length < 0 || cursor + length > buffer.length) {
      throw new Error(`Record is truncated while reading ${label}.`);
    }
  }

  function readString() {
    requireBytes(4, 'string length');
    const length = buffer.readUInt32BE(cursor);
    cursor += 4;
    if (length > MAX_VALUE_BYTES) {
      throw new Error(`String length exceeds the ${MAX_VALUE_BYTES}-byte limit.`);
    }
    requireBytes(length, 'string data');
    const value = decodeLabVIEWString(buffer.subarray(cursor, cursor + length));
    cursor += length;
    return value;
  }

  function readInteger(type) {
    const readers = {
      i8: [1, 'readInt8'],
      u8: [1, 'readUInt8'],
      i16: [2, 'readInt16BE'],
      u16: [2, 'readUInt16BE'],
      i32: [4, 'readInt32BE'],
      u32: [4, 'readUInt32BE'],
      i64: [8, 'readBigInt64BE'],
      u64: [8, 'readBigUInt64BE'],
    };
    const [byteLength, method] = readers[type];
    requireBytes(byteLength, `${type.toUpperCase()} value`);
    const value = view[method](cursor);
    cursor += byteLength;
    return typeof value === 'bigint' ? value.toString() : value;
  }

  function readBoolean() {
    requireBytes(1, 'Boolean value');
    const value = view.readUInt8(cursor);
    cursor += 1;
    if (value > 1) {
      throw new Error(`Invalid Boolean value: ${value}.`);
    }
    return value === 1;
  }

  function formatBinaryFloat(significand, binaryExponent, negative, precision) {
    if (significand === 0n) {
      return negative ? '-0' : '0';
    }

    let numerator = significand;
    let denominator = 1n;
    if (binaryExponent >= 0) {
      numerator <<= BigInt(binaryExponent);
    } else {
      denominator <<= BigInt(-binaryExponent);
    }

    function compareWithPowerOfTen(power) {
      if (power >= 0) {
        const right = denominator * 10n ** BigInt(power);
        return numerator < right ? -1 : numerator > right ? 1 : 0;
      }
      const left = numerator * 10n ** BigInt(-power);
      return left < denominator ? -1 : left > denominator ? 1 : 0;
    }

    const bitExponent = significand.toString(2).length - 1 + binaryExponent;
    let decimalExponent = Math.floor(bitExponent * Math.LOG10E * Math.LN2);
    while (compareWithPowerOfTen(decimalExponent) < 0) {
      decimalExponent -= 1;
    }
    while (compareWithPowerOfTen(decimalExponent + 1) >= 0) {
      decimalExponent += 1;
    }

    const decimalShift = precision - 1 - decimalExponent;
    let scaledNumerator = numerator;
    let scaledDenominator = denominator;
    if (decimalShift >= 0) {
      scaledNumerator *= 10n ** BigInt(decimalShift);
    } else {
      scaledDenominator *= 10n ** BigInt(-decimalShift);
    }

    let rounded = scaledNumerator / scaledDenominator;
    const remainder = scaledNumerator % scaledDenominator;
    if (remainder * 2n >= scaledDenominator) {
      rounded += 1n;
    }
    if (rounded >= 10n ** BigInt(precision)) {
      rounded /= 10n;
      decimalExponent += 1;
    }

    const digits = rounded.toString().padStart(precision, '0').replace(/0+$/, '');
    const mantissa = digits.length === 1 ? digits : `${digits[0]}.${digits.slice(1)}`;
    return `${negative ? '-' : ''}${mantissa}e${decimalExponent}`;
  }

  function readExtended() {
    requireBytes(16, 'IEEE binary128 EXT value');
    const high = view.readBigUInt64BE(cursor);
    const low = view.readBigUInt64BE(cursor + 8);
    cursor += 16;

    const negative = (high >> 63n) !== 0n;
    const exponent = Number((high >> 48n) & 0x7fffn);
    const fraction = ((high & 0x0000ffffffffffffn) << 64n) | low;
    if (exponent === 0x7fff) {
      return fraction === 0n ? (negative ? '-Infinity' : 'Infinity') : 'NaN';
    }
    if (exponent === 0 && fraction === 0n) {
      return negative ? '-0' : '0';
    }

    const significand = exponent === 0 ? fraction : (1n << 112n) | fraction;
    const binaryExponent = (exponent === 0 ? 1 : exponent) - 16383 - 112;
    return formatBinaryFloat(significand, binaryExponent, negative, 36);
  }

  function readScalar(type, node, isArrayElement = false) {
    if (type === 'boolean') {
      return readBoolean();
    }
    if (type === 'string') {
      return readString();
    }
    if (INTEGER_TYPES.has(type)) {
      return readInteger(type);
    }
    if (type === 'sng') {
      requireBytes(4, 'SGL value');
      const value = view.readFloatBE(cursor);
      cursor += 4;
      return value;
    }
    if (type === 'dbl') {
      requireBytes(8, 'DBL value');
      const value = view.readDoubleBE(cursor);
      cursor += 8;
      return value;
    }
    if (type === 'ext') {
      return readExtended();
    }
    if (type === 'enum') {
      const representation = isArrayElement ? node.elementRepresentation : node.representation;
      const labels = isArrayElement ? node.elementLabels : node.labels;
      const value = readInteger(representation);
      return {
        enumValue: value,
        label: labels && labels[Number(value)] !== undefined ? labels[Number(value)] : null,
      };
    }
    throw new Error(`Unsupported scalar type: ${type}.`);
  }

  function readValue(node, depth) {
    if (depth > MAX_SCHEMA_DEPTH) {
      throw new Error(`The data type cannot be nested more than ${MAX_SCHEMA_DEPTH} levels.`);
    }
    if (node.type === 'array') {
      requireBytes(4, `array length for "${node.name}"`);
      const length = buffer.readUInt32BE(cursor);
      cursor += 4;
      if (length > MAX_ARRAY_LENGTH) {
        throw new Error(`Array "${node.name}" exceeds the ${MAX_ARRAY_LENGTH}-element limit.`);
      }
      const values = new Array(length);
      for (let index = 0; index < length; index += 1) {
        values[index] = readScalar(node.elementType, node, true);
      }
      return values;
    }
    if (node.type === 'cluster') {
      const value = {};
      for (const field of node.fields) {
        value[field.name] = readValue(field, depth + 1);
      }
      return value;
    }
    return readScalar(node.type, node);
  }

  return readValue(schema, 0);
}

async function readPage(handle, fileSize, header, schema, startRecord, pageSize = DEFAULT_PAGE_SIZE) {
  validateSchema(schema);
  if (!Number.isInteger(startRecord) || startRecord < 0 || startRecord >= header.recordCount) {
    throw new Error('The requested record page is outside the file.');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_RECORDS) {
    throw new Error(`Records per page must be an integer between 1 and ${MAX_PAGE_RECORDS}.`);
  }

  const requestedCount = Math.min(pageSize, header.recordCount - startRecord);
  const availableOffsets = requestedCount + (startRecord + requestedCount < header.recordCount ? 1 : 0);
  const index = await readExactly(handle, header.indexOffset + startRecord * 4, availableOffsets * 4);
  const offsets = Array.from({ length: availableOffsets }, (_, indexNumber) =>
    index.readUInt32BE(indexNumber * 4),
  );

  for (let indexNumber = 0; indexNumber < offsets.length; indexNumber += 1) {
    const offset = offsets[indexNumber];
    if (offset < HEADER_SIZE || offset >= fileSize) {
      throw new Error(`Record index ${startRecord + indexNumber} points outside the file.`);
    }
    if (indexNumber > 0 && offset <= offsets[indexNumber - 1]) {
      throw new Error('The Datalog record index is not strictly increasing.');
    }
  }

  const pageOffsets = offsets.slice(0, requestedCount);
  const recordEnds = pageOffsets.map((_, indexNumber) =>
    indexNumber + 1 < offsets.length ? offsets[indexNumber + 1] : fileSize,
  );
  let count = 0;
  let byteLength = 0;
  for (let indexNumber = 0; indexNumber < pageOffsets.length; indexNumber += 1) {
    const size = recordEnds[indexNumber] - pageOffsets[indexNumber];
    if (size <= 0) {
      throw new Error(`Record ${startRecord + indexNumber + 1} has an invalid size.`);
    }
    if (byteLength + size > MAX_PAGE_BYTES) {
      if (count === 0) {
        throw new Error(`Record ${startRecord + 1} exceeds the ${MAX_PAGE_BYTES}-byte page limit.`);
      }
      break;
    }
    byteLength += size;
    count += 1;
  }

  const firstOffset = pageOffsets[0];
  const endOffset = recordEnds[count - 1];
  const bytes = await readExactly(handle, firstOffset, endOffset - firstOffset);
  const rows = [];

  for (let indexNumber = 0; indexNumber < count; indexNumber += 1) {
    const recordStart = pageOffsets[indexNumber] - firstOffset;
    const recordEnd = recordEnds[indexNumber] - firstOffset;
    rows.push(decodeRecord(bytes.subarray(recordStart, recordEnd), schema));
  }

  return {
    rows,
    startRecord,
    recordCount: header.recordCount,
    hasPrevious: startRecord > 0,
    hasNext: startRecord + rows.length < header.recordCount,
  };
}

async function openDatalog(filePath) {
  const handle = await fs.open(filePath, 'r');
  try {
    const stat = await handle.stat();
    const header = parseHeader(await readExactly(handle, 0, HEADER_SIZE), stat.size);
    const typeDescriptorLength = header.indexOffset - HEADER_SIZE;
    let suggestedSchema;
    let typeWarning;
    if (typeDescriptorLength > MAX_TYPE_DESCRIPTOR_BYTES) {
      typeWarning = `The file's type metadata exceeds the ${MAX_TYPE_DESCRIPTOR_BYTES}-byte parsing limit.`;
    } else if (typeDescriptorLength > 0) {
      try {
        const typeDescriptor = await readExactly(handle, HEADER_SIZE, typeDescriptorLength);
        suggestedSchema = parseTypeDescriptor(typeDescriptor);
        if (!suggestedSchema) {
          typeWarning = 'The file does not contain a recognizable record type descriptor.';
        } else {
          validateSchema(suggestedSchema);
        }
      } catch (error) {
        typeWarning = error.message;
      }
    }
    return { handle, fileSize: stat.size, header, suggestedSchema, typeWarning };
  } catch (error) {
    await handle.close();
    throw error;
  }
}

module.exports = {
  decodeRecord,
  openDatalog,
  parseHeader,
  readPage,
  validateSchema,
};
