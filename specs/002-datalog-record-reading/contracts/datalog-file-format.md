# Datalog File Format Contract

This contract describes the file layouts supported by the current reader and representative fixtures. It does not claim compatibility with every LabVIEW release. Add a new layout only after its scope is explicitly accepted and a representative fixture is available.

## File Structure

- A file begins with a 16-byte header. Bytes 0–3 contain the ASCII signature `DTLG`.
- Bytes 8–11 contain the unsigned 32-bit big-endian record count.
- Bytes 12–15 contain the unsigned 32-bit big-endian offset of the record index.
- Optional type descriptor data occupies the bytes between the header and the index.
- The index contains one unsigned 32-bit big-endian byte offset per record. Offsets must be strictly increasing and point within the file.
- Record bytes run from each indexed offset to the next indexed offset; the last record ends at end-of-file.

## Record Encoding

- Records contain field values consecutively in the order defined by a matching root Cluster schema.
- Multibyte integers, floating-point fields, string lengths, and array lengths use big-endian encoding.
- Strings begin with a 32-bit byte length; arrays begin with a 32-bit element count.
- Booleans occupy one byte and only values `0` and `1` are valid.
- I64/U64 values retain their exact decimal representation.
- EXT fields use IEEE binary128 (16 bytes); other EXT encodings are unsupported.
- Enums use their configured integer representation and may have ordered labels.
- Arrays are one-dimensional and contain supported scalar types.

## Descriptor and Schema Limits

- A schema root must be a Cluster; each field must have a non-empty name and a supported type.
- Nested schemas may not exceed 16 levels.
- Embedded type descriptors over 4 MiB are not parsed.
- String payloads over 16 MiB and arrays over 1,000,000 elements are rejected.

## Error Contract

- Invalid signatures, out-of-range or unordered index offsets, truncated values, invalid Booleans, unsupported types, unsupported EXT formats, and invalid schemas are reported as errors.
- Malformed or unsupported embedded metadata may produce a type warning; it does not by itself make an otherwise valid Datalog file unreadable.
- The reader must not return partial values as a successfully decoded record.
