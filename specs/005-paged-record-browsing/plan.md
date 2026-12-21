# Implementation Plan: Paged Record Browsing

**Branch**: `005-paged-record-browsing` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Provide configurable, bounded browsing of indexed Datalog records in the existing VS Code Webview. Reuse the reader's random-access file handle and record index, the existing page-size and byte limits, and the current page navigation and error flow. A valid file with no records replaces any previously displayed file state and receives a red “No records” status with page loading and navigation disabled.

## Technical Context

**Language/Version**: JavaScript, CommonJS, Node.js 20 or newer in the extension environment

**Primary Dependencies**: VS Code Extension API, Node.js file handles, browser-native Webview HTML/CSS/JavaScript; no new dependencies

**Storage**: Local Datalog file and its existing record index; no paging data is persisted

**Testing**: `npm test` (`node --test`) for reader behavior; manual Webview validation for page size, navigation, empty state, and visible failures

**Target Platform**: VS Code desktop extension host and Webview; local Datalog files

**Project Type**: VS Code extension with a Webview UI and local-file reader

**Performance Goals**: Read only the index entries and record bytes needed for the requested page. Limit a page to 10,000 records and 8 MiB of record data; do not read record data before an explicit page request.

**Constraints**: Default page size 50; accepted page size 1–10,000; page starts are zero-based internally and displayed record numbers are one-based; an oversized first record fails explicitly; a byte-limited page may contain fewer records than requested; a zero-record header may use an index-offset sentinel of zero; no-record files replace prior UI state and show a red status while disabling page loading/navigation.

**Scale/Scope**: One local file per viewer panel, with record counts larger than an individual page; no remote service, whole-file record buffering, or persistent page cache

## Constitution Check

The constitution contains only unfilled template placeholders and no ratified project principles. Constitution gates are therefore skipped. The plan reuses the existing single-project extension, local-file access, and Webview; it adds no dependency, service, or additional project boundary. No complexity exception is needed.

## Project Structure

### Documentation (this feature)

```text
specs/005-paged-record-browsing/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── paged-record-browsing.md
└── quickstart.md
```

### Source Code (repository root)

```text
src/
├── datalog.js       # Indexed file reading, page limits, and page result metadata
└── extension.js     # Webview message handling and error delivery
media/
├── app.js           # Page-size input, navigation, status, and record table
└── styles.css       # Existing separate, scrollable editor and table layout
test/
└── datalog.test.js  # Page boundary, size, and bounded-read tests
```

**Structure Decision**: Keep the feature inside the existing VS Code extension. `src/datalog.js` remains responsible for validated indexed reads; `src/extension.js` relays page requests and errors; `media/app.js` owns page controls and presentation. Reuse the current layout in `media/styles.css` and existing Node tests, with manual Webview validation for interaction-only behavior.

## Design Review

- Preserve the indexed random-access reader; do not load record data for the entire file.
- Treat `startRecord` as a zero-based record index in messages and use one-based numbering only in the displayed table.
- A successful page contains a contiguous range. If the byte cap stops a page early, the next request begins after the number of rows actually returned, not after the requested page size.
- Keep current controls and bounds: page size defaults to 50 and is limited to 1–10,000; each page reads at most 8 MiB of record data.
- If no record can fit because the first record alone exceeds the byte limit, fail the request explicitly and replace the prior table with an error.
- For a valid file with zero records, replace prior file UI state, show a red “No records” status in the page-status field, and disable page loading and both navigation directions; do not issue an invalid page read.
- Preserve visible page range/total count, first/last-page button states, and stale-row removal on failure.
- Do not add a paging framework, dependency, persistent cache, or changes to Datalog file contents.

## Post-Design Constitution Check

The design remains within the existing extension/Webview architecture, uses local indexed reads, and adds no dependencies or external interfaces. No ratified constitution gates apply and no complexity exception is needed.
