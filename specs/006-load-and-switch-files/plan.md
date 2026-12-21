# Implementation Plan: Load and Switch Datalog Files

**Branch**: `006-load-and-switch-files` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Open the LabVIEW Datalog Viewer without requiring a file selection at command launch, then let users load one local `.dat` file and replace it in the same viewer. Use a staged replacement: open and validate the candidate and its applicable record type before swapping the active file. Preserve the current file if selection is cancelled or loading fails. Prevent starting a file selection during a page read or export, and release the prior file only after active reads have finished.

## Technical Context

**Language/Version**: JavaScript, CommonJS, Node.js 20 or newer in the VS Code extension host

**Primary Dependencies**: VS Code Extension API for Webview panels, file dialogs, and file URIs; Node.js file handles and promises; browser-native Webview HTML/CSS/JavaScript; no new dependencies

**Storage**: Local Datalog file and its adjacent validated `<filename>.dat.type.json` sidecar; no new persistent session state

**Testing**: `npm test` (`node --test`) for reader and schema regressions; manual Extension Development Host validation for initial launch, load, replacement, cancellation, failures, and busy-state behavior

**Target Platform**: VS Code desktop extension host and Webview; local `.dat` files

**Project Type**: VS Code extension with a Webview UI and local-file reader

**Performance Goals**: Do not read file records before a page request. While a page read is in progress, prevent another file selection; do not close the active file handle until all reads using it have completed.

**Constraints**: One active local Datalog file per viewer panel; local files only; one file per picker action; candidate load must complete before replacement; cancellation and failure retain the previously active file; a valid sidecar takes precedence over metadata suggestion; export and page-read operations cannot conflict with starting replacement.

**Scale/Scope**: One file selection and one active file per Webview panel; no remote storage, multi-file session, or background batch loading

## Constitution Check

The project constitution is an unfilled template with placeholder principles and governance text. There are no enforceable project-specific gates. The design reuses the existing single-project extension, local-file access, and Webview; it adds no dependency, service, or project boundary. No constitution conflict or complexity exception is identified.

## Project Structure

### Documentation (this feature)

```text
specs/006-load-and-switch-files/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── load-and-switch-files.md
└── quickstart.md
```

### Source Code (repository root)

```text
src/
├── extension.js       # Viewer command, file picker, staged replacement, handle lifecycle
├── datalog.js         # Open/validate local Datalog file and header
└── typeDescriptor.js  # Optional schema suggestions from file metadata
media/
├── app.js             # Load action, busy state, active file presentation
└── styles.css         # Existing viewer layout and status styling
test/
└── datalog.test.js    # Datalog header/open validation regression tests
```

**Structure Decision**: Keep file-session orchestration in `src/extension.js`; it owns the VS Code picker, candidate file, active file handle, page-read lifecycle, and file-specific Webview messages. Keep header validation and metadata parsing in `src/datalog.js` and `src/typeDescriptor.js`. The Webview in `media/app.js` owns the visible load action and busy-state presentation.

## Design Review

- The viewer command creates the Webview directly; it does not open a picker or require an initial file.
- A single-file local picker is opened from the Webview's visible **Load datalog file** action.
- Treat replacement as a staged operation: keep the current file and UI state until the selected candidate has opened and its saved/metadata/manual type state has resolved.
- On cancellation or any candidate failure, retain the previous active file, type, page, and navigation state; report load failures explicitly.
- On a successful replacement, send the new initialization state, clear page/navigation state, and then release the previous handle after active reads have finished.
- Disable the visible load action while a page read or export is in progress. Guard the extension-host message handler as well so a direct or delayed message cannot open a competing picker.
- Preserve type precedence: valid per-file sidecar, supported metadata suggestion, then manual root schema.
- Reject non-local resources and allow only one `.dat` file per selection.
- Do not add a second file-session abstraction, dependency, or file modification behavior.

## Post-Design Constitution Check

The design follows the existing extension-host/Webview boundary, local-file-only behavior, and single-panel lifecycle. It introduces no dependencies or remote interactions. No ratified constitution gates apply and no complexity exception is needed.
