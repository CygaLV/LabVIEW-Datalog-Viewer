# Quickstart: Validate Editable Record Type

## Prerequisites

- Node.js and npm installed
- VS Code meeting the extension's declared engine requirement
- A representative local Datalog file, including one with nested fields or enums if available

## Automated regression check

From the repository root, run:

```sh
npm test
```

Expected result: all existing reader, schema, CSV, and XLSX tests pass.

## Manual Webview validation

1. Launch the extension in an Extension Development Host and open a representative Datalog file.
2. Verify that a valid saved `<filename>.dat.type.json` definition is loaded. If none exists, verify that metadata is suggested when available, otherwise the manual record type editor is shown.
3. Add, remove, rename, and change fields at the top level and within a cluster. Confirm field order and nesting remain correct.
4. Configure an enum's integer representation and optional labels. Add a one-dimensional array of supported scalar elements.
5. Load a page and verify its values and headings match the current schema.
6. With rows displayed, edit a field name, type, enum property, or cluster structure. Verify the table clears immediately, page navigation and page export are unavailable, and no rows return until **Load page** is explicitly selected.
7. Explicitly load the page again. Verify results use the new schema. If the type is invalid for the data, verify the table stays clear and a visible error is shown; correct the schema and load again.
8. Save a valid schema. Verify success feedback appears beside the save action and fades after a short interval.
9. Close and reopen the same Datalog file. Verify the saved schema, field order, names, enum representations, and labels are restored, and the Datalog source remains unchanged.
10. Grow and nest the schema. Verify the type editor and record table remain separate and usable without overlap.

Expected result: the editor persists a validated per-file schema, decodes only on explicit load, clears old rows whenever the schema changes, and reports invalid schemas or decode failures without stale data.
