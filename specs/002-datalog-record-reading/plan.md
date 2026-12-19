# Implementation Plan: LabVIEW Datalog Record Reading

**Branch**: `SpecKit` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Define the reader's supported indexed Datalog file profile, schema-driven value decoding, error behavior, and validation strategy. The feature is scoped to local Datalog layouts confirmed by the current reader and representative fixtures; add other layouts only when explicitly required. The existing implementation is in `src/datalog.js` and `src/typeDescriptor.js`, with the VS Code workflow in `src/extension.js`.

## Technical Context

**Language/Version**: JavaScript using CommonJS; the Node.js runtime is supplied by the VS Code extension host and is not separately pinned in `package.json`.

**Primary Dependencies**: Node.js built-ins (`node:fs/promises`, `Buffer`, `TextDecoder`, and `BigInt`) and the VS Code extension API. No new dependencies are required. `exceljs` is used by export functionality and is outside this reader feature's implementation scope.

**Storage**: Local `.dat` files are opened read-only. The reader keeps an open file handle and reads indexed byte ranges; no database or remote storage is used.

**Testing**: `npm test` runs the existing Node.js test suite. Reader and descriptor coverage is in `test/datalog.test.js`; representative sample files are in the repository root.

**Target Platform**: VS Code `^1.85.0` on supported desktop platforms.

**Project Type**: VS Code extension with a schema-driven binary reader and webview-based viewer.

**Performance Goals**: Read requested indexed record ranges rather than loading the full file. No latency target is specified. Preserve the current bounded-read behavior, including the 10,000-record page limit and 8 MiB page byte cap.

**Constraints**: Accept only file layouts confirmed by the implementation and representative fixtures; require the `DTLG` signature and in-bounds increasing record offsets; decode multibyte values as big-endian; require a matching root Cluster schema; preserve I64/U64 decimal values; support UTF-8 with Windows-1252 fallback and IEEE binary128 EXT only; report malformed or unsupported data explicitly.

**Scale/Scope**: One local indexed Datalog file at a time. This feature covers header/index parsing, schema validation, embedded type descriptor parsing, record decoding, and read errors. Record-type editing, metadata suggestion UX, and page-size/navigation controls are specified separately; existing page limits remain constraints of the reader.

## Constitution Check

The project constitution is still the unratified SpecKit template and contains placeholders rather than project principles. No authoritative constitution gates can be evaluated. This design retains the existing JavaScript/VS Code architecture, introduces no dependency, and keeps support bounded to verified Datalog layouts.

**Pre-design gate**: PASS — no ratified principles or explicit governance gates are available; no design choice conflicts with the clarified feature scope.

## Project Structure

### Documentation (this feature)

```text
specs/002-datalog-record-reading/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── datalog-file-format.md
│   └── reader-user-workflow.md
└── tasks.md             # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── datalog.js            # Header/index reading, schema validation, record decoding
├── typeDescriptor.js     # Embedded type descriptor parsing
└── extension.js          # VS Code command and reader workflow
media/
└── app.js                # Webview value presentation
test/
└── datalog.test.js       # Reader, descriptor, decoding, and malformed-input tests
Example Datalog File.dat
Example Datalog File_Cluster.dat
Example Datalog File_Enum.dat
Example Datalog File_Ext.dat
```

**Structure Decision**: Keep binary parsing and type descriptor parsing in their existing `src/` modules, invoke them from the extension workflow, and validate them through `test/datalog.test.js` and the existing sample files. No new runtime module or dependency is required by this plan.

## Phase 0: Research

See [research.md](./research.md). The clarified compatibility scope and current parser/tests resolve the format decisions; official Node.js and VS Code references support the existing runtime choices.

## Phase 1: Design

- [Data model](./data-model.md) defines the file, record, schema, value, and validation constraints.
- [Datalog file format contract](./contracts/datalog-file-format.md) defines the supported on-disk profile.
- [Reader workflow contract](./contracts/reader-user-workflow.md) defines how the VS Code user invokes and observes reading.
- [Quickstart](./quickstart.md) provides test and manual validation scenarios.

**Post-design gate**: PASS — the design adds no runtime interfaces or dependencies and is consistent with the clarified feature spec. The constitution remains an unratified template, so no additional governance gates can be checked.

## Complexity Tracking

No constitution violations or additional architectural complexity.
