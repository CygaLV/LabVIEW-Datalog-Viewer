# Tasks: Multi-Format Record Export

**Input**: Design documents from `specs/007-multi-format-export/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: The specification defines an independent test for each user story, so focused automated tests are included before their related implementation tasks. The quickstart also defines manual Webview acceptance checks.

**Organization**: Tasks are grouped by user story and ordered by the dependencies described below.

## Phase 1: Setup

**Purpose**: Confirm project setup.

The existing JavaScript project, ExcelJS dependency, and Node.js test runner already satisfy this feature's setup needs. No setup changes are required.

## Phase 2: Foundational

**Purpose**: Shared prerequisites for user stories.

The existing Datalog reader, schema validation, Webview message channel, and local save-dialog support provide the required foundation. No additional foundational code is required.

---

## Phase 3: User Story 1 - Export a page or the complete file (Priority: P1)

**Goal**: Export exactly the displayed page or every record from the loaded file, using the correct schema and preserving source record numbers and order.

**Independent Test**: Export a displayed page and a multi-page file; verify row counts, order, record numbers, and that page export uses its associated schema.

### Tests for User Story 1

- [X] T001 [P] [US1] Add a CSV exporter test for multiple input pages, asserting exact row count, source order, and record numbers in `test/csvExport.test.js`.
- [X] T002 [P] [US1] Add an XLSX exporter test for multiple input pages, asserting exact row count, source order, and record numbers in `test/xlsxExport.test.js`.

### Implementation for User Story 1

- [X] T003 [US1] Implement and verify page/file export selection, page availability, schema choice, and local destination handling in `media/app.js` and `src/extension.js`, following `data-model.md` definitions for `ExportRequest.scope`, `ExportRequest.schema`, `ExportRequest.destination`, and `ExportedRecord.recordNumber`.

**Checkpoint**: Page export contains only the displayed page with its associated schema; file export contains all records in source order using the current schema.

---

## Phase 4: User Story 2 - Choose the export representation (Priority: P1)

**Goal**: Offer Flat (CSV), Flat (XLSX), and Structured (XLSX) for both export scopes, with the specified workbook structure and values.

**Independent Test**: Export the same records in the three formats; compare format choices, field names, values, extensions, worksheet name, and recursive merged headers.

### Tests for User Story 2

- [X] T004 [P] [US2] Add XLSX exporter tests for row and column limit failures, clear errors, and absence of a partial destination file in `test/xlsxExport.test.js`.

### Implementation for User Story 2

- [X] T005 [P] [US2] Implement and verify flat and structured workbook layouts, worksheet naming, typed values, recursive merged headers, and XLSX limit handling in `src/xlsxExport.js`, following `data-model.md` definitions for `ExportRequest.format` and `ExportedRecord.values`.
- [X] T006 [P] [US2] Implement and verify the three format choices and host dispatch for both export scopes in `media/app.js` and `src/extension.js`, following the `ExportRequest.format` definition in `data-model.md` and the message shapes in `contracts/export-workflow.md`.

**Checkpoint**: Both export actions offer the same three formats; flat and structured XLSX satisfy their header and workbook requirements.

---

## Phase 5: User Story 3 - Export raw CSV with a chosen delimiter (Priority: P2)

**Goal**: Let users choose a supported CSV delimiter, understand raw-output risks, and reject invalid custom delimiters before writing.

**Independent Test**: Export using tab, comma, semicolon, and a valid custom character; verify raw unescaped output. Verify invalid custom input is rejected and warnings describe delimiter and line-break risks.

### Tests for User Story 3

- [X] T007 [P] [US3] Extend `test/csvExport.test.js` to cover tab, comma, semicolon, a valid custom delimiter, raw fields, enum label/raw-value formatting, and invalid multi-character, quote, and line-break delimiters.

### Implementation for User Story 3

- [X] T008 [P] [US3] Implement and verify the CSV delimiter dialog, supported choices, custom-character validation, and raw-output warning in `media/app.js` and `src/extension.js`, following the `ExportRequest.delimiter` definition in `data-model.md` and `contracts/export-workflow.md`.
- [X] T009 [P] [US3] Implement and verify raw CSV serialization, array and enum formatting, record numbering, record-count checks, and temporary-file cleanup in `src/csvExport.js`, following `data-model.md` definitions for `ExportRequest.delimiter`, `ExportRequest.destination`, `ExportedRecord.recordNumber`, and `ExportedRecord.values`.

**Checkpoint**: CSV uses the selected permitted delimiter without quoting or escaping, and invalid input does not start an export.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete workflow and keep the acceptance guide accurate.

- [X] T010 Run the automated and manual scenarios in `specs/007-multi-format-export/quickstart.md`; resolve any discovered export or documentation gaps in `src/`, `media/`, `test/`, or the quickstart.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No work is required; the project dependencies and test infrastructure already exist.
- **Foundational (Phase 2)**: No work is required; existing reader, validation, and Webview infrastructure are sufficient.
- **User Story 1 (Phase 3)**: Can start immediately.
- **User Story 2 (Phase 4)**: Follows User Story 1 because both formats are applied to the page/file export entry points.
- **User Story 3 (Phase 5)**: Follows User Story 2 because the CSV delimiter flow starts after selecting the CSV format.
- **Polish (Phase 6)**: Depends on all three user stories.

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on another user story.
- **User Story 2 (P1)**: Depends on the page/file export entry points from User Story 1.
- **User Story 3 (P2)**: Depends on the CSV format choice from User Story 2.

### Within Each User Story

- Add or update the focused tests before the corresponding implementation.
- User Story 1 test tasks T001 and T002 can run in parallel because they update separate test files.
- After T004, User Story 2 implementation tasks T005 and T006 can run in parallel because they update separate feature areas.
- After T007, User Story 3 implementation tasks T008 and T009 can run in parallel because they update separate files.
- Run the end-to-end validation task only after the user stories are complete.

## Parallel Opportunities

### User Story 1

```text
T001: CSV multi-page record-order tests in test/csvExport.test.js
T002: XLSX multi-page record-order tests in test/xlsxExport.test.js
```

### User Story 2

```text
After T004:
T005: XLSX layouts and limit handling in src/xlsxExport.js
T006: Format choices and dispatch in media/app.js and src/extension.js
```

### User Story 3

```text
After T007:
T008: Delimiter dialog and validation in media/app.js
T009: Raw CSV writer behavior in src/csvExport.js
```

## Implementation Strategy

### MVP First

User Story 1 is the first increment. A usable MVP also needs the Flat (XLSX) path from User Story 2; without a selected output representation, page/file export has no complete output contract. Deliver page/file scope plus Flat (XLSX), then add Structured (XLSX) and CSV.

### Incremental Delivery

1. Complete User Story 1 and validate page/file record selection and numbering.
2. Complete User Story 2 and validate all format choices plus both XLSX layouts.
3. Complete User Story 3 and validate delimiter choices, raw output, and invalid-input handling.
4. Run all automated and manual scenarios in the quickstart.

## Notes

- Every task uses the required checkbox, sequential ID, optional parallel marker, user-story label where applicable, and explicit file path.
- `[P]` marks tasks that can proceed in parallel without touching the same files or depending on incomplete work.
- Data-model constraints are cited at their implementing tasks so `data-model.md` remains the canonical source.
