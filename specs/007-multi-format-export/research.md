# Research: Multi-Format Record Export

## Decisions

### Preserve the existing VS Code Webview message boundary

- **Decision**: Keep export choices in the Webview and perform file access, Datalog reads, save-dialog handling, and serialization in the extension host.
- **Rationale**: The VS Code Webview API documents message passing between the Webview and extension as the communication mechanism. The repository already uses this boundary for viewer actions and status updates.
- **Alternatives considered**: Move export file access into the Webview, which is not appropriate for this extension's local-file workflow and would duplicate host responsibilities; add new extension commands, which is unnecessary for actions already scoped to the viewer.
- **Source**: [VS Code Webview API](https://code.visualstudio.com/api/extension-guides/webview).

### Use bounded record pages and ExcelJS streaming output

- **Decision**: Read whole-file records in bounded pages and write XLSX through ExcelJS's streaming workbook writer.
- **Rationale**: Whole-file export should not retain all decoded records or the complete workbook in memory. The project already pages records and declares ExcelJS as a runtime dependency.
- **Alternatives considered**: Load the full dataset and workbook in memory, increasing memory use with file size; implement XLSX packaging directly, duplicating a maintained library's responsibilities.
- **Source**: [ExcelJS project documentation](https://github.com/exceljs/exceljs), including its streaming XLSX writer.

### Report operation status through VS Code and Webview channels

- **Decision**: Keep progress reporting in the extension host with VS Code's progress API and send user-readable completion or error status back to the Webview.
- **Rationale**: VS Code's extension API exposes `window.withProgress`; the repository already reports export status through Webview messages. This keeps the operation visible without adding a separate progress UI framework.
- **Alternatives considered**: Silent background writing, which makes long operations harder to understand; an additional progress dependency, which duplicates host capabilities.
- **Source**: [VS Code API reference](https://code.visualstudio.com/api/references/vscode-api#window.withProgress) and [VS Code Webview API](https://code.visualstudio.com/api/extension-guides/webview).

### Publish only complete local output files

- **Decision**: Write to a unique temporary file in the destination directory and rename it to the selected destination only after successful serialization and record-count validation.
- **Rationale**: This supports the specification's no-partial-output requirement and keeps final outputs separate from in-progress writes. The current CSV and XLSX serializers already follow this pattern.
- **Alternatives considered**: Write directly to the destination and attempt to remove partial output after an error, which risks exposing incomplete data if cleanup fails.
- **Source**: Project-local implementation pattern in `src/csvExport.js` and `src/xlsxExport.js`.

## Resolved Technical Context

- JavaScript/CommonJS and the VS Code extension host are established project choices.
- ExcelJS is already declared as a dependency; no dependency change is needed.
- `npm test` runs the built-in Node.js test runner.
- The specification does not define a quantitative throughput target. Bounded page reads and streaming XLSX output are the resource-management approach; no performance claim is added.
