# Implementation Plan: Editable Record Type

**Branch**: `SpecKit` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

The feature provides an editable ordered LabVIEW record schema, enum configuration, per-file persistence, and clear recovery from schema/decode errors. Extend the existing VS Code Webview editor and extension message flow; retain the current schema validator and Datalog decoder. Any schema edit invalidates and clears the displayed page. An explicit page load is required to show data decoded against the updated schema.

## Technical Context

**Language/Version**: JavaScript, CommonJS; the extension runs in the VS Code extension host. Packaging is supported with Node.js 20 or newer.

**Primary Dependencies**: VS Code Extension API; browser-native Webview HTML/CSS/JavaScript; `exceljs` for XLSX export; no new dependencies planned

**Storage**: Local Datalog file and adjacent `<filename>.dat.type.json` sidecar containing the validated schema

**Testing**: `npm test` (`node --test`) for decoder and export regression coverage; manual Webview checks for editing, persistence, invalidation, layout, and errors

**Target Platform**: VS Code desktop extension host and Webview; local Datalog files

**Project Type**: VS Code extension with a Webview UI and local-file reader

**Performance Goals**: Preserve bounded page reading and current page-size limits; schema editing must not decode records until the user explicitly loads a page

**Constraints**: Field order must match record byte order; root remains a cluster; only reader-supported types and one-dimensional arrays of supported scalars are valid; nested schemas are limited by the existing validator; edits must not modify the source Datalog file

**Scale/Scope**: One user-edited schema per local Datalog file; records remain paged, and the schema is small relative to the file data

## Constitution Check

The project constitution remains an unratified template with placeholder principles and governance text. It defines no enforceable project-specific gates. The design extends the existing single-project Webview and file-sidecar pattern, adds no dependencies or remote services, and preserves local-file-only behavior. No constitution conflict or complexity exception is identified.

## Project Structure

### Documentation (this feature)

```text
specs/003-record-type-editor/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── record-type-editor.md
└── quickstart.md
```

### Source Code (repository root)

```text
src/
├── extension.js       # Webview host, schema sidecar I/O, page decoding and message handling
├── datalog.js         # Schema validation and record/page decoding
└── typeDescriptor.js # Optional schema suggestions from Datalog metadata
media/
├── app.js             # Schema editor, page state and rendering
└── styles.css         # Responsive layout and error/status presentation
test/
├── datalog.test.js
├── csvExport.test.js
└── xlsxExport.test.js
```

**Structure Decision**: Keep schema editing in the existing Webview (`media/app.js` and `src/extension.js` markup), schema validation/decoding in `src/datalog.js`, and sidecar persistence in the extension host. Extend existing unit tests where practical; verify Webview interactions manually using the validation guide.

## Design Review

- Preserve the canonical recursive schema shape and validation rules already used by the decoder.
- Treat the current page as a snapshot associated with the schema used to decode it. On every effective schema edit, immediately clear its table, page metadata, navigation state, and page-export eligibility.
- Notify the extension host that the page is invalid so it cannot be exported using an obsolete schema. Associate page requests/responses with the schema revision so a late response from an earlier request cannot repopulate the table.
- Only an explicit **Load page** action starts decoding after an edit. A successful current-revision result becomes the new displayed page; a failed decode leaves no rows and reports the error.
- Retain the existing adjacent sidecar file, saved-type precedence over metadata suggestions, and save validation.
- Use the existing Webview layout, theme variables, status regions, and error presentation; do not add dependencies or alter Datalog bytes.

## Post-Design Constitution Check

The design reuses the established schema, Webview, sidecar, paging, and validation patterns. It adds no external service, new dependency, or source-file mutation. The page invalidation requirement prevents stale decoded values from being mistaken for results under an edited type. No constitution conflict or complexity exception is identified.
