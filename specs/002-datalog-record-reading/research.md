# Research: LabVIEW Datalog Record Reading

## Decision 1: Bound compatibility to verified file layouts

- **Decision**: Define support by the Datalog layouts accepted by the current reader and represented by valid fixtures. Treat other LabVIEW Datalog variants as out of scope until explicitly added.
- **Rationale**: This follows the clarification in `spec.md` and avoids claiming universal compatibility without version-specific evidence.
- **Alternatives considered**: Claim support for every LabVIEW release, or add user-selectable format profiles. Neither is required by the current scope.
- **Evidence**: `src/datalog.js`, `src/typeDescriptor.js`, `test/datalog.test.js`, and the repository-root `Example Datalog File*.dat` samples.

## Decision 2: Preserve the current schema-driven, big-endian decoding profile

- **Decision**: Parse the DTLG header and offset index, then decode each record in field order using a root Cluster schema. Multibyte numeric values and length fields use big-endian reads. Treat Booleans as one byte (`0` or `1`), strings as UTF-8 with a Windows-1252 fallback, I64/U64 as exact decimal strings, and EXT as IEEE binary128.
- **Rationale**: These rules are implemented and covered by the current reader tests. Explicit bounds checks and errors prevent a malformed or mismatched record from being presented as valid.
- **Alternatives considered**: Decode without a matching schema, silently accept invalid Boolean values, replace malformed UTF-8, coerce 64-bit values to JavaScript `Number`, or support other EXT formats. These would conflict with the current implementation or lose correctness.
- **Evidence**: `src/datalog.js`, `src/typeDescriptor.js`, and the tests for scalar values, arrays, enums, strings, truncation, invalid Booleans, and metadata parsing in `test/datalog.test.js`.

## Decision 3: Keep the reader on existing Node.js and VS Code APIs

- **Decision**: Use the existing CommonJS extension architecture, Node.js `fs/promises` and `Buffer` operations, and the VS Code extension API. Add no reader dependency.
- **Rationale**: The repository already uses asynchronous file handles and checked Buffer reads; the Node.js APIs provide the primitives needed for this format, while VS Code supplies the command and local-file selection flow.
- **Alternatives considered**: Introducing a binary parsing package, a separate service, or a new storage layer. These add complexity without a demonstrated need.
- **References**:
  - Node.js Buffer API: https://nodejs.org/api/buffer.html
  - Node.js file system API: https://nodejs.org/api/fs.html
  - VS Code API reference: https://code.visualstudio.com/api/references/vscode-api

## Unknowns and Research Dispatch

No unresolved format question or technology choice remains after clarification. Research focused on the existing implementation, its fixtures/tests, and official runtime API references; no new external format compatibility is assumed.
