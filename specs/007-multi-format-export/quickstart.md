# Quickstart: Multi-Format Record Export

## Prerequisites

- VS Code 1.85 or newer.
- Node.js and npm installed for running the project tests.
- A supported LabVIEW Datalog file with a valid record type.

## Automated Validation

Run the complete test suite:

```sh
npm test
```

Run the export-specific tests:

```sh
node --test test/csvExport.test.js test/xlsxExport.test.js
```

Expected result: all selected tests pass, covering raw CSV delimiters, flat and structured XLSX output, array formatting, enum formatting in XLSX, and XLSX cell-limit failure without a partial output.

## Manual End-to-End Validation

1. Open a Datalog file in the LabVIEW Datalog Viewer and load a page.
2. Export the page as Flat (CSV), Flat (XLSX), and Structured (XLSX).
   - Confirm each file contains exactly the displayed records and begins with a record-number column.
   - Confirm flat XLSX uses dotted nested field names and structured XLSX displays recursive merged cluster headings.
3. Export the entire file in each format.
   - Confirm every source record appears once and source order is preserved.
4. Export CSV using tab, comma, semicolon, and a custom single character.
   - Confirm values are not quoted or escaped and the selected delimiter is used.
   - Confirm the warning explains that embedded delimiters and line breaks may disrupt alignment.
5. Cancel format selection, delimiter selection, and destination selection in turn.
   - Confirm the export stops and no partial destination file remains.
6. If testing an XLSX limit, verify that the export reports a clear error and does not leave a partial destination file.

For Webview message shapes and completion/error behavior, see [the export workflow contract](./contracts/export-workflow.md). For export request and record semantics, see [the data model](./data-model.md).
