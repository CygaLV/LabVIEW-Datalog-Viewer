const MAX_TYPE_COUNT = 4_096;
const UTF8_DECODER = new TextDecoder('utf-8', { fatal: true });
const WINDOWS_1252_DECODER = new TextDecoder('windows-1252');
const SCALAR_TYPES = new Map([
  [0x4001, 'i8'],
  [0x4002, 'i16'],
  [0x4003, 'i32'],
  [0x4004, 'i64'],
  [0x4005, 'u8'],
  [0x4006, 'u16'],
  [0x4007, 'u32'],
  [0x4008, 'u64'],
  [0x4009, 'sng'],
  [0x400a, 'dbl'],
  [0x400b, 'ext'],
  [0x4021, 'boolean'],
  [0x4030, 'string'],
]);
const ENUM_REPRESENTATIONS = new Map([
  [0x4015, 'u8'],
  [0x4016, 'u16'],
  [0x4017, 'u32'],
]);

function requireBytes(buffer, offset, length, label) {
  if (!Number.isSafeInteger(length) || length < 0 || offset + length > buffer.length) {
    throw new Error(`The Datalog type descriptor is truncated while reading ${label}.`);
  }
}

function readName(buffer, offset) {
  requireBytes(buffer, offset, 1, 'a field name length');
  const length = buffer.readUInt8(offset);
  offset += 1;
  requireBytes(buffer, offset, length, 'a field name');
  const nameBytes = buffer.subarray(offset, offset + length);
  let name;
  try {
    name = UTF8_DECODER.decode(nameBytes);
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
    name = WINDOWS_1252_DECODER.decode(nameBytes);
  }
  return {
    name,
    nextOffset: offset + length,
  };
}

function checkPadding(buffer, offset) {
  for (let index = offset; index < buffer.length; index += 1) {
    if (buffer[index] !== 0) {
      throw new Error('The Datalog type descriptor contains unexpected trailing data.');
    }
  }
}

function parseClusterBody(buffer, offset) {
  requireBytes(buffer, offset, 4, 'a cluster header');
  const typeCode = buffer.readUInt16BE(offset);
  if (typeCode !== 0x4050) {
    throw new Error(`Expected a cluster descriptor, found type 0x${typeCode.toString(16)}.`);
  }
  const fieldCount = buffer.readUInt16BE(offset + 2);
  if (fieldCount > MAX_TYPE_COUNT) {
    throw new Error('The Datalog cluster descriptor contains too many fields.');
  }
  offset += 4;
  requireBytes(buffer, offset, fieldCount * 2, 'cluster field references');
  const references = Array.from({ length: fieldCount }, (_, index) =>
    buffer.readUInt16BE(offset + index * 2),
  );
  offset += fieldCount * 2;
  const fieldName = readName(buffer, offset);
  checkPadding(buffer, fieldName.nextOffset);
  return { name: fieldName.name, references };
}

function parseDescriptorNode(buffer) {
  requireBytes(buffer, 0, 4, 'a type entry');
  const length = buffer.readUInt16BE(0);
  if (length !== buffer.length) {
    throw new Error('The Datalog type descriptor contains an invalid entry length.');
  }
  const typeCode = buffer.readUInt16BE(2);
  let offset = 4;

  if (typeCode === 0x00f1) {
    requireBytes(buffer, offset, 9, 'a typedef name');
    offset += 8;
    const typeName = readName(buffer, offset);
    offset = typeName.nextOffset;
    requireBytes(buffer, offset, 3, 'the typedef cluster descriptor');
    offset += 2;
    const cluster = parseClusterBody(buffer, offset);
    return { kind: 'typedef', ...cluster };
  }

  if (typeCode === 0x4050) {
    return { kind: 'cluster', ...parseClusterBody(buffer, 2) };
  }

  if (typeCode === 0x4040) {
    requireBytes(buffer, offset, 8, 'an array descriptor');
    const dimensions = buffer.readUInt16BE(offset);
    if (dimensions !== 1) {
      throw new Error(`Arrays with ${dimensions} dimensions are not supported.`);
    }
    offset += 2 + dimensions * 4;
    requireBytes(buffer, offset, 2, 'an array element type reference');
    const elementReference = buffer.readUInt16BE(offset);
    offset += 2;
    const fieldName = readName(buffer, offset);
    checkPadding(buffer, fieldName.nextOffset);
    return { kind: 'array', name: fieldName.name, elementReference };
  }

  if (ENUM_REPRESENTATIONS.has(typeCode)) {
    requireBytes(buffer, offset, 2, 'an enum label count');
    const labelCount = buffer.readUInt16BE(offset);
    offset += 2;
    const labels = [];
    for (let index = 0; index < labelCount; index += 1) {
      const label = readName(buffer, offset);
      labels.push(label.name);
      offset = label.nextOffset;
    }
    const fieldName = readName(buffer, offset);
    checkPadding(buffer, fieldName.nextOffset);
    return {
      kind: 'enum',
      name: fieldName.name,
      representation: ENUM_REPRESENTATIONS.get(typeCode),
      labels,
    };
  }

  if (SCALAR_TYPES.has(typeCode)) {
    if (typeCode === 0x4030) {
      requireBytes(buffer, offset, 4, 'string type flags');
      offset += 4;
    }
    const fieldName = readName(buffer, offset);
    checkPadding(buffer, fieldName.nextOffset);
    return {
      kind: 'scalar',
      name: fieldName.name,
      type: SCALAR_TYPES.get(typeCode),
    };
  }

  throw new Error(`The Datalog type descriptor contains unsupported type 0x${typeCode.toString(16)}.`);
}

function parseTypeDescriptor(buffer) {
  if (buffer.length === 0) {
    return undefined;
  }
  requireBytes(buffer, 0, 4, 'the type count');
  const typeCount = buffer.readUInt32BE(0);
  if (typeCount < 1 || typeCount > MAX_TYPE_COUNT) {
    throw new Error(`The Datalog type descriptor has an invalid type count (${typeCount}).`);
  }

  const types = [];
  let offset = 4;
  for (let index = 0; index < typeCount; index += 1) {
    requireBytes(buffer, offset, 2, `type ${index + 1}'s length`);
    const length = buffer.readUInt16BE(offset);
    if (length < 4) {
      throw new Error(`Datalog type descriptor entry ${index + 1} has an invalid length.`);
    }
    requireBytes(buffer, offset, length, `type ${index + 1}`);
    types.push(parseDescriptorNode(buffer.subarray(offset, offset + length)));
    offset += length;
  }

  requireBytes(buffer, offset, 4, 'the root type reference');
  offset += 2;
  const rootReference = buffer.readUInt16BE(offset);
  offset += 2;
  checkPadding(buffer, offset);
  if (rootReference >= types.length) {
    throw new Error('The Datalog type descriptor refers to a missing root type.');
  }

  function buildNode(reference, ancestry = new Set()) {
    if (!Number.isInteger(reference) || reference < 0 || reference >= types.length) {
      throw new Error(`The Datalog type descriptor refers to missing type ${reference}.`);
    }
    if (ancestry.has(reference)) {
      throw new Error('The Datalog type descriptor contains a recursive cluster.');
    }
    const descriptor = types[reference];
    if (descriptor.kind === 'scalar') {
      return { name: descriptor.name, type: descriptor.type };
    }
    if (descriptor.kind === 'enum') {
      return {
        name: descriptor.name,
        type: 'enum',
        representation: descriptor.representation,
        labels: descriptor.labels,
      };
    }
    if (descriptor.kind === 'array') {
      const element = types[descriptor.elementReference];
      if (!element || element.kind === 'cluster' || element.kind === 'array' || element.kind === 'typedef') {
        throw new Error(`Array "${descriptor.name}" has an unsupported element type.`);
      }
      if (element.kind === 'enum') {
        return {
          name: descriptor.name,
          type: 'array',
          elementType: 'enum',
          elementRepresentation: element.representation,
          elementLabels: element.labels,
        };
      }
      return {
        name: descriptor.name,
        type: 'array',
        elementType: element.type,
      };
    }
    if (descriptor.kind === 'cluster' || descriptor.kind === 'typedef') {
      const nextAncestry = new Set(ancestry);
      nextAncestry.add(reference);
      return {
        name: descriptor.name,
        type: 'cluster',
        fields: descriptor.references.map((childReference) => buildNode(childReference, nextAncestry)),
      };
    }
    throw new Error('The Datalog type descriptor does not describe a supported record type.');
  }

  const root = buildNode(rootReference);
  if (root.type !== 'cluster') {
    throw new Error('The Datalog type descriptor root is not a cluster.');
  }
  return { name: 'Record', type: 'cluster', fields: root.fields };
}

module.exports = { parseTypeDescriptor };
