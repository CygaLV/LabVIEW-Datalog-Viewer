# Data Model: LabVIEW Datalog Record Reading

This feature reads local indexed Datalog files and decodes each record against a matching schema. The entities below describe the input and decoded data; they do not introduce persistent application storage.

## Entities

### Datalog File

- **Identity**: Local filesystem path for the selected `.dat` file.
- **Header**: 16 bytes; starts with the ASCII signature `DTLG`.
- **Record count**: Unsigned 32-bit big-endian value at byte offset 8.
- **Index offset**: Unsigned 32-bit big-endian value at byte offset 12.
- **Type descriptor**: Optional bytes between the header and the record index; parsed as a suggestion, not required for opening a file.
- **Record index**: One unsigned 32-bit big-endian offset per record, strictly increasing and within file bounds.
- **Lifecycle**: Opened after the header is validated; closed when replaced, invalid during initialization, or when the viewer is disposed.
- **Constraints**: Local files only; only layouts confirmed by the current reader and representative fixtures are claimed as supported.

### Record

- **Identity**: One-based display number derived from its zero-based index position.
- **Byte range**: Starts at its index offset and ends at the next record offset, or at end-of-file for the last record.
- **Values**: Ordered fields decoded according to the matching root Cluster schema.
- **Constraints**: Every required field must decode completely. Truncated or malformed values produce an error rather than a partial record.

### Record Type Schema

- **Root**: A named Cluster containing an ordered list of fields.
- **Field**: Name and type; nested clusters contain their own ordered fields.
- **Array**: One-dimensional, length-prefixed sequence of supported scalar values.
- **Enum**: Integer storage representation with optional ordered labels.
- **EXT**: IEEE binary128 only.
- **Constraints**: Field names are non-empty; the root must be a Cluster; nesting is limited to 16 levels; unsupported types or representations are rejected. Embedded type descriptors larger than 4 MiB are not parsed.

### Record Value

- **Supported scalar types**: Boolean, string, signed and unsigned 8/16/32/64-bit integers, SGL, DBL, EXT, and enum.
- **Boolean**: One byte; `0` is false, `1` is true, all other values are invalid.
- **String**: Unsigned 32-bit big-endian byte length followed by UTF-8 data; invalid UTF-8 is decoded as Windows-1252. String payload is limited to 16 MiB.
- **Integer**: Multibyte values are big-endian. I64/U64 values are represented as decimal strings to preserve exact precision.
- **Array**: Unsigned 32-bit big-endian element count followed by the encoded scalar elements; maximum 1,000,000 elements.
- **EXT**: 16-byte IEEE binary128 value.
- **Enum output**: Raw integer value plus the corresponding label when one is configured; otherwise label is absent.

## Relationships

- A Datalog File contains an ordered Record Index and zero or more Records.
- A Datalog File may contain an embedded Type Descriptor that yields a Record Type Schema suggestion.
- A Record is decoded using one Record Type Schema; its ordered fields produce Record Values.

## Validation Rules

- The Datalog signature and header/index ranges must be valid before records are read.
- Index offsets must be in file bounds and strictly increasing.
- Schema structure, type names, enum representations, depth, and array element types are validated before decoding.
- Every field read must fit within its record byte range.
- Unsupported layouts, malformed metadata, invalid Booleans, truncated values, and unsupported types must not yield success-shaped partial records.
