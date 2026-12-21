# Export Workflow Contract

## Entry Points

The export workflow is available in the Datalog Viewer Webview:

- **Export page** is enabled only when a page is displayed.
- **Export file** is enabled when a Datalog file and a non-empty current record schema are available.
- Both actions offer Flat (CSV), Flat (XLSX), and Structured (XLSX).

## Webview-to-Host Messages

### Export page

```json
{
  "type": "exportPage",
  "format": "structured-xlsx"
}
```

`format` is one of `csv`, `flat-xlsx`, or `structured-xlsx`. For `csv`, `delimiter` is also supplied; it is omitted for XLSX formats.

The host uses the displayed page's rows, starting record number, and associated schema. A schema supplied for another view state must not replace the page schema.

### Export file

```json
{
  "type": "exportFile",
  "schema": {
    "name": "Record",
    "type": "cluster",
    "fields": [
      { "name": "value", "type": "u16" }
    ]
  },
  "format": "csv",
  "delimiter": ";"
}
```

`schema` is the current validated record schema. `format` is one of `csv`, `flat-xlsx`, or `structured-xlsx`. `delimiter` is required only for `csv`.

The host reads all records from the loaded Datalog file in bounded pages and applies the current record schema.

For CSV, the UI offers tab, comma, semicolon, and a custom one-character delimiter. A custom delimiter cannot be a quote or line break. The format and delimiter dialogs warn that raw values containing delimiters or line breaks may disrupt columns or rows.

## Host-to-Webview Messages

| Message | Meaning |
|---|---|
| `{ "type": "exportStarted" }` | The destination was selected and writing has begun. |
| `{ "type": "exportFinished", "message": "..." }` | The export completed, or the user canceled destination selection. |
| `{ "type": "exportError", "message": "..." }` | Validation, read, write, or destination handling failed. |

The host also uses VS Code's progress notification for active writes and reports processed records for whole-file exports.

## Output Guarantees

- The first output column is the source record number.
- CSV is raw delimited text with a `.csv` extension; XLSX is a workbook with a `Records` worksheet and `.xlsx` extension.
- Output is written to a temporary file beside the selected destination and published only after the write succeeds.
- Canceling a choice or destination, or encountering a supported XLSX size limit, leaves no partial destination file.
