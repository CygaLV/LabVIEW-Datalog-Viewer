---
description: "Implementation tasks for the User Documentation feature"
---

# Tasks: User Documentation

**Input**: Design documents from `specs/009-user-documentation/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, and `quickstart.md`

**Tests**: No new test tasks are included because the feature specification does not request tests. Validate the documentation against the independent criteria and quickstart scenarios.

**Organization**: Tasks are grouped by user story to enable incremental implementation and review.

## Phase 1: Setup

**Purpose**: Confirm the existing documentation target and required screenshot assets.

- [ ] T001 Inspect `README.md` and confirm the required assets exist: `media/record-type-custom-field-names.png`, `media/export-format-dialog.png`, `media/csv-custom-delimiter.png`, `media/flat-export-header.png`, and `media/structured-export-header.png`.

---

## Phase 2: Foundational

**Purpose**: Establish an accurate baseline of the released user-facing behavior before editing the guide.

- [ ] T002 Cross-check the documented command, loading, record types, paging, limits, and exports against `src/extension.js`, `src/datalog.js`, `src/typeDescriptor.js`, `src/csvExport.js`, and `src/xlsxExport.js`; update `specs/009-user-documentation/contracts/user-workflow.md` if any contract detail is inaccurate.

**Checkpoint**: The user workflow contract matches the existing implementation; README work can begin.

---

## Phase 3: User Story 1 - Learn the extension's workflow (Priority: P1) 🎯 MVP

**Goal**: Enable a new user to open the viewer, load a file, configure its record type, browse records, and reach the export actions using the README alone.

**Independent Test**: Give a user only `README.md` and a supported sample file; verify that they can follow the documented loading, type configuration, and browsing workflow and identify how to export.

### Implementation for User Story 1

- [ ] T003 Update `README.md` with the install and launch steps, file loading and replacement, record type editing and saving, browsing, supported types, and user-relevant limits. Follow the canonical definitions in `specs/009-user-documentation/data-model.md`: `User Guide.Location`, `User Guide.Language`, `User Guide.Purpose`, `User Guide.Required sections`, `User Guide.Constraints`, `Guide Section.Fields`, `Guide Section.Relationship`, and `Guide Section.Constraints`.

**Checkpoint**: A new user can follow the README through loading and browsing a Datalog file.

---

## Phase 4: User Story 2 - Understand visual export and naming options (Priority: P2)

**Goal**: Show users the export format differences, CSV delimiter flow, and custom record field naming through accurate descriptions and screenshots.

**Independent Test**: Review `README.md` on GitHub and confirm the format descriptions and all requested screenshot categories render beside accurate captions.

### Implementation for User Story 2

- [ ] T004 Update the export content in `README.md` to describe page and full-file exports, Flat (CSV), Flat (XLSX), Structured (XLSX), and raw CSV delimiter risks; add captions and repository-relative links for the required screenshot assets. Follow `specs/009-user-documentation/data-model.md`: `Screenshot Asset.Fields`, `Screenshot Asset.Required subjects and assets`, `Screenshot Asset.Constraints`, `Export Format Description.Fields`, `Export Format Description.Values`, `Export Format Description.Relationship`, and `Export Format Description.Constraints`.

**Checkpoint**: The export layouts and all requested visual examples are understandable from the README.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Confirm the complete guide is accurate, linked, and within scope.

- [ ] T005 Review `README.md` against `specs/009-user-documentation/spec.md`, `specs/009-user-documentation/contracts/user-workflow.md`, and `specs/009-user-documentation/quickstart.md`; verify all screenshot links resolve to files under `media/`, CSV warnings are explicit, and no development or publishing instructions remain.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup; blocks user story work until the behavior contract is verified.
- **User Story 1 (Phase 3)**: Depends on the Foundational phase.
- **User Story 2 (Phase 4)**: Depends on the Foundational phase. Its README edit follows US1 to avoid concurrent edits to the same file; it has no feature-level dependency on US1.
- **Polish (Phase 5)**: Depends on both user story tasks.

### User Story Dependencies

- **US1 (P1)**: Starts after the Foundational phase; no dependency on another user story.
- **US2 (P2)**: Starts after the Foundational phase; independently reviewable, but execute after US1 because both stories update `README.md`.

### Parallel Opportunities

- No implementation tasks are marked `[P]`: all story implementation tasks target the same `README.md`, and the foundational contract audit must complete before those edits.
- The five screenshot files are individually readable, but splitting their README references into concurrent tasks would create edits to the same file.

### Parallel Example: User Story 1

No safe task-level parallel execution is available; complete T003 as a single README update after T002.

### Parallel Example: User Story 2

No safe task-level parallel execution is available; complete T004 as a single README update after T003.

---

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational tasks (T001–T002).
2. Complete User Story 1 (T003) and review its independent test criterion.
3. User Story 1 is the P1 MVP; complete User Story 2 before considering the full feature done.

### Incremental Delivery

1. Verify the behavior contract.
2. Add the core user workflow guide for US1.
3. Add export explanations and screenshot coverage for US2.
4. Complete the cross-cutting review in T005.
