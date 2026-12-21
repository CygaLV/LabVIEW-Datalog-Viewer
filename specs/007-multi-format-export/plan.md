# Implementation Plan: Multi-Format Record Export

**Branch**: `007-multi-format-export` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Provide page-scoped and whole-file export through the existing VS Code Webview. Reuse the Datalog reader to obtain records, flatten cluster leaves for CSV and flat XLSX, and build recursive merged headers for structured XLSX. Write CSV as raw delimited text and XLSX with ExcelJS. Stream whole-file exports in bounded record pages and publish completed local files only after successful writes.

## Technical Context

**Language/Version**: JavaScript (CommonJS), running in the VS Code extension host on Node.js.

**Primary Dependencies**: VS Code Extension API; ExcelJS `^4.4.0` for XLSX writing. Use Node.js built-ins for filesystem operations, temporary names, and tests.

**Storage**: Read the loaded local Datalog file; write the selected CSV or XLSX destination locally. No database or persistent export state.

**Testing**: Node.js built-in test runner via `npm test`; focused coverage in `test/csvExport.test.js` and `test/xlsxExport.test.js`.

**Target Platform**: VS Code 1.85+ desktop extension host, with a Webview UI and local file destinations.

**Project Type**: VS Code extension with a Webview-based viewer.

**Performance Goals**: No numeric latency or throughput target is specified. Keep whole-file export bounded by reading records in pages and use ExcelJS's streaming workbook writer.

**Constraints**: Preserve raw, unescaped CSV semantics; use one CSV field per flattened leaf plus the record number; enforce XLSX row, column, and cell-length limits; leave no partial destination file on failure or cancellation.

**Scale/Scope**: Export either the displayed page or every record in the currently loaded file. Whole-file reads use bounded pages of up to 10,000 records. CSV size is limited by available local storage; XLSX is limited by Excel worksheet and cell constraints.

## Constitution Check

The project constitution file contains template placeholders rather than ratified principles or enforceable gates. No project-specific constitutional restriction applies to this design. The existing project test command and targeted export tests provide the validation gates.

**Pre-design gate**: PASS — no defined constitutional gate is violated.

## Project Structure

### Documentation (this feature)

```text
specs/007-multi-format-export/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── export-workflow.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── csvExport.js          # Raw delimited CSV writer and delimiter validation
├── datalog.js            # Datalog reader and paged record access
├── extension.js          # VS Code host, destination picker, paging, progress, messages
└── xlsxExport.js         # Flat and structured XLSX layouts and streaming writer
media/
├── app.js                # Webview export choices and status
└── styles.css            # Existing Webview styling
test/
├── csvExport.test.js     # Raw CSV and delimiter behavior
└── xlsxExport.test.js    # Flat/structured workbook and limit behavior
```

**Structure Decision**: Keep the feature in the existing single-project extension layout. Export serialization belongs in dedicated `src` modules, while `src/extension.js` coordinates the loaded Datalog, VS Code save dialog, and Webview protocol. User interaction stays in `media/app.js`; tests use the existing Node.js test runner.

## Design Decisions

- Reuse the existing Datalog schema validation and paged reader rather than adding an export-specific parser.
- Resolve the page schema and rows from the displayed page; resolve whole-file rows from the current schema and source file.
- Flatten cluster leaves using dotted field paths for CSV and flat XLSX. Structured XLSX uses recursive cluster levels and merged headings.
- Serialize enum label and raw numeric value together in one cell; serialize array elements comma-separated within one field.
- Use a temporary file beside the selected destination and rename it only after a complete, validated write.
- Add no dependencies or public extension commands; communicate export actions through the existing Webview message channel.

## Constitution Check (Post-Design)

**Post-design gate**: PASS — the design adds no new project, service, dependency, or persistence layer. It reuses existing patterns and includes focused format and failure-path validation.

## Complexity Tracking

No constitutional violations or additional architectural complexity require justification.
