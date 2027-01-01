# Implementation Plan: Search File Occurrences

**Branch**: `Search` | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

## Summary

Add a Search action to the loaded-file viewer that opens one associated search webview. Users can define typed filters over the active record schema, scan the complete file in bounded batches, follow progress, cancel the scan, and inspect matching rows with their source record numbers. Reuse the current Datalog reader and VS Code webview messaging patterns; add no third-party dependencies or version migrations.

## Technical Context

**Language/Version**: JavaScript, CommonJS, Node.js extension host (development and tests use Node.js 24 LTS)

**Primary Dependencies**: VS Code Extension API; existing `src/datalog.js` reader and webview resources. No new dependencies.

**Storage**: Local Datalog file read through the existing open file handle; search filters and results are transient and are not persisted.

**Testing**: `node --test`; focused tests in `test/search.test.js` and targeted additions to existing extension/webview tests where practical.

**Target Platform**: VS Code desktop extension host with the project's existing local-file support.

**Project Type**: VS Code extension with a Node.js host and browser-based webviews.

**Performance Goals**: Search every record in any file the viewer can load; process records in bounded page batches, report progress after each batch, and observe cancellation between batches. No fixed wall-clock completion target is specified.

**Constraints**: Preserve the existing 8 MiB per-page read bound and 10,000-record page-size maximum; do not add a smaller whole-file limit. A single record that exceeds the existing page byte bound remains an explicit read error, matching current page-loading behavior. Preserve exact integer values represented as decimal strings and enums represented by raw value plus optional label. Keep UI text in English, render untrusted file values as text, and retain the existing webview content security policy.

**Scale/Scope**: One active search tab per main viewer panel; arbitrary filter count; complete loaded-file scan; matches streamed to the search webview in source order without a search-result count cap.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **English documentation and UI**: Pass. New interface labels, statuses, errors, tests, and design documents will be in English.
- **Latest supported LTS**: Pass. Keep the existing JavaScript/Node and VS Code targets; no runtime or tool migration is part of this feature.
- **Approved version migrations**: Pass. No dependency manifest or lockfile changes are planned.
- **Open-source licensing**: Pass. No third-party library is added or upgraded.
- **Local data handling**: Pass. Search reads the user-selected local Datalog file and keeps filters/results transient; it makes no network requests and persists no record data.
- **Webview safety and error handling**: Pass with design constraints. Keep the restrictive CSP, construct result tables with DOM text content, validate search messages and filters at the host boundary, and surface read/decode errors explicitly.

## Project Structure

### Documentation (this feature)

```text
specs/010-record-search/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── search-workflow.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── extension.js           # Main panel, associated search panel lifecycle, file scan orchestration
├── datalog.js             # Existing indexed record reader reused for bounded scan batches
├── search.js              # Search filter validation, schema paths, and matching rules
└── searchWorker.js        # Isolated batch evaluation and regex matching; terminated on cancellation
media/
├── app.js                 # Main viewer Search action and current schema handoff
├── search.js              # Filter editor, progress/cancel controls, and result table
└── styles.css             # Shared theme-aware webview styling
test/
├── datalog.test.js
├── search.test.js         # Filter semantics, validation, field types, and cancellation behavior
└── ...
```

**Structure Decision**: Extend the existing single VS Code extension. Keep Datalog parsing in `src/datalog.js`, implement pure filter and schema logic in `src/search.js`, and add a worker for evaluating each decoded batch so long-running regular-expression evaluation can be interrupted without blocking the extension host. Use a distinct webview panel for search, created and disposed by the owning main panel. Extend the existing webview assets rather than introducing another application or dependency.

## Constitution Check (Post-Design)

- English-only interface and documentation remain required: **Pass**.
- No version migration or dependency addition is required: **Pass**.
- Local file data is not persisted or sent to external services: **Pass**.
- Search results are treated as untrusted display data and emitted via text-only DOM updates: **Pass**.
- Search and cancellation failures have explicit completion/error states; stale results are cleared or removed on unsuccessful runs: **Pass**.

## Complexity Tracking

No constitution violations or dependency/version exceptions are required.
