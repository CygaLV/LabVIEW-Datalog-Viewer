# Quickstart: Validate Datalog Record Reading

## Prerequisites

- Node.js and npm.
- VS Code 1.85 or newer.
- The repository's representative `.dat` files in the project root.

## Automated Validation

From the repository root:

```sh
npm install
npm test
```

**Expected**: The Node.js test suite completes successfully. `test/datalog.test.js` covers header validation, descriptors, schemas, scalar and array decoding, invalid and truncated values, and text/integer precision.

## Manual Extension Validation

1. Open the repository in VS Code and start the extension with **Run Extension** (F5).
2. In the Extension Development Host, run **LabVIEW Datalog Viewer: Open Datalog File** and select **Load datalog file**.
3. Open representative files from the repository root, including `Example Datalog File.dat`, `Example Datalog File_Cluster.dat`, `Example Datalog File_Enum.dat`, and `Example Datalog File_Ext.dat`.
4. Use the suggested schema when available, or provide a matching record type, then select **Load page**.

**Expected**: Supported records display in source order; nested clusters, enums, strings, integer precision, and binary128 EXT values retain their specified meaning. Any malformed or unsupported data produces an explicit error rather than partial output.

## Contract References

- Supported bytes, schema rules, and error conditions: [datalog-file-format.md](./contracts/datalog-file-format.md).
- User-facing steps and results: [reader-user-workflow.md](./contracts/reader-user-workflow.md).
- Entity definitions and constraints: [data-model.md](./data-model.md).
