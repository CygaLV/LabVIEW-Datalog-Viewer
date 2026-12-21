---

description: "Implementation tasks for Paged Record Browsing"
---

# Tasks: Paged Record Browsing

**Input**: Design documents in `specs/005-paged-record-browsing/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/paged-record-browsing.md`, `quickstart.md`

**Tests**: The specification does not request TDD or new automated test cases. Use the existing `npm test` suite and the manual Webview scenarios in `quickstart.md`.

## Phase 1: Setup

**Purpose**: Reuse the current JavaScript extension, Webview, and Node test setup.

No setup tasks are needed.

---

## Phase 2: Foundational

**Purpose**: Reuse the existing Datalog reader, index access, and Webview message channel.

No foundational tasks are needed.

---

## Phase 3: User Story 1 - Choose how many records to inspect (Priority: P1) 🎯 MVP

**Goal**: Load bounded record pages with a configurable size and present a clear state for valid empty files.

**Independent Test**: Open a multi-record file; verify the default page size and valid limits, load a page, then open a valid empty file and verify the “No records” status with page actions disabled.

### Implementation

- [X] T001 [US1] Enforce the default and browser validation for the page-size input in `src/extension.js` and `media/app.js`, following `Page request.pageSize` in `specs/005-paged-record-browsing/data-model.md`.
- [X] T002 [US1] In `media/app.js`, replace the prior file's type/page state on initialization, display the red “No records” status, disable page loading and both navigation controls, and avoid sending a `Page request.startRecord` when `Datalog file header.recordCount` is zero, using `specs/005-paged-record-browsing/data-model.md`.
- [X] T003 [P] [US1] Style the page-status error state red and keep the record table below the editor and independently scrollable at narrow widths in `media/styles.css`, as required by FR-008 and FR-010 in `specs/005-paged-record-browsing/spec.md`.
- [X] T004 [P] [US1] Implement or preserve bounded indexed page reads in `src/datalog.js` and cover the zero-record index sentinel in `test/datalog.test.js` according to FR-004–FR-006, validating `Page request.schema` and using `Datalog file header.indexOffset`, `Datalog file header.recordCount`, `Page request.startRecord`, and `Page request.pageSize` as defined in `specs/005-paged-record-browsing/data-model.md`.

**Checkpoint**: Page size and empty-file behavior are clear, and record data is read only in bounded pages.

---

## Phase 4: User Story 2 - Navigate through a file (Priority: P1)

**Goal**: Navigate every contiguous record range and show accurate record positions and page availability.

**Independent Test**: Browse a multi-page fixture forward and backward, verify one-based record numbers and displayed ranges, and confirm the first and last page disable the unavailable direction. If a byte-limited page is short, confirm the next page begins at the next undisplayed record.

### Implementation

- [X] T005 [US2] Implement forward/back navigation and page status in `media/app.js`; advance using `Record page.startRecord` and the actual `Record page.rows`, display `Record page.recordCount`, and set controls from `Record page.hasPrevious` and `Record page.hasNext` as defined in `specs/005-paged-record-browsing/data-model.md`.

**Checkpoint**: Users can navigate forward and backward without skipping records, including after a page is shortened by the byte limit.

---

## Phase 5: User Story 3 - See clear page outcomes (Priority: P2)

**Goal**: Replace stale table contents with a visible error when a page cannot be decoded.

**Independent Test**: Load a valid page, request a page with a mismatched type or an oversized first record, and verify that the table is replaced by a visible error and no partial rows remain.

### Implementation

- [X] T006 [US3] Deliver page-read failures from `src/extension.js` and clear stale rows while presenting the error in `media/app.js`; validate `Page request.schema`, `Page request.startRecord`, and `Page request.pageSize`, and ensure failed results never leave `Record page.rows` visible as the current page, following `specs/005-paged-record-browsing/contracts/paged-record-browsing.md`.

**Checkpoint**: Success and failure are distinguishable, and a failed request cannot leave stale data presented as its result.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete feature against regression and end-to-end scenarios.

- [X] T007 Run `npm test` and complete the manual validation scenarios in `specs/005-paged-record-browsing/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks; use the existing project setup.
- **Foundational (Phase 2)**: No tasks; the existing reader and message channel are sufficient.
- **User Story 1 (Phase 3)**: Starts directly. Page-size and empty-state UI work is sequential because it touches `media/app.js`; responsive/status styling and indexed reader work can proceed in parallel.
- **User Story 2 (Phase 4)**: Follows User Story 1 because navigation consumes the bounded page results and controls.
- **User Story 3 (Phase 5)**: Follows the page request and navigation flow; errors are presented through the same message/result channel.
- **Polish (Phase 6)**: Depends on all stories being implemented.

### User Story Dependencies

- **User Story 1 (P1)**: Independent MVP; provides bounded page requests and the empty-file state.
- **User Story 2 (P1)**: Depends on page results from User Story 1.
- **User Story 3 (P2)**: Depends on page requests and results from User Stories 1 and 2.

### Task Dependency Graph

```text
T001 -> T002 ─┐
T003 ─────────┼-> T005 -> T006 -> T007
T004 ─────────┘
```

### Parallel Opportunities

- T003 (status and responsive styling in `media/styles.css`) and T004 (bounded reader in `src/datalog.js` and regression test) are independent of each other and can proceed alongside the sequential UI tasks.
- No parallel tasks are defined within User Stories 2 or 3 because each story has one implementation task.

### Parallel Example: User Story 1

```text
T001 -> T002: page-size UI followed by empty-file UI (shared `media/app.js`)

In parallel with that sequence:
T003: status styling and responsive layout in media/styles.css
T004: bounded indexed reads in src/datalog.js and test/datalog.test.js
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001 and T002 for page-size and empty-file behavior.
2. Complete T003 and T004, in parallel where practical, to preserve layout and bounded reads.
3. Validate User Story 1 independently using its quickstart scenarios.

### Incremental Delivery

1. Deliver User Story 1: configurable bounded pages and an explicit empty state.
2. Add User Story 2: contiguous forward/back navigation and accurate page status.
3. Add User Story 3: clear errors with stale rows removed.
4. Run `npm test` and complete the manual Webview validation.

## Notes

- Every task uses the required checkbox, sequential ID, user-story label where applicable, and explicit repository file paths.
- Constrained data-model fields are cited by their exact entity and field in implementation task descriptions.
- Existing page-size and byte limits are canonical in `data-model.md`; no new dependency or whole-file record buffer is planned.
