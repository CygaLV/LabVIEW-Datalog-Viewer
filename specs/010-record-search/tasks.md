# Tasks: Search File Occurrences

**Input**: Design documents from `specs/010-record-search/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/search-workflow.md](./contracts/search-workflow.md), [quickstart.md](./quickstart.md)

**Tests**: Focused automated tests are included because the specification requires acceptance tests. End-to-end panel and lifecycle scenarios are covered by the manual validation steps in `quickstart.md`.

**Organization**: Tasks are grouped by user story so each increment can be implemented and validated independently after shared prerequisites.

## Phase 1: Setup

**Purpose**: Project initialization and basic structure.

No setup changes are required: the repository already has the CommonJS extension layout, Node test runner, and installed project dependencies. Do not change dependency manifests or versions for this feature.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Provide schema field discovery and reusable search primitives needed by all user stories.

- [ ] T001 Add schema-path and field-option unit tests in `test/search.test.js`, covering nested cluster leaf paths, displayed arrays, and rejection of unknown paths.
- [ ] T002 Implement schema field discovery and path validation in `src/search.js`; enforce `Search Filter.fieldPath` resolution and derive `Search Filter.fieldType` from the active schema as defined in `data-model.md`.

**Checkpoint**: Shared schema discovery is tested and available before story-specific search behavior is added.

---

## Phase 3: User Story 1 - Search a loaded file (Priority: P1) 🎯 MVP

**Goal**: Open a distinct Search tab, run one numeric or string filter across the loaded file, and inspect matching rows with source record positions and progress/cancellation.

**Independent Test**: Load a fixture with known numeric and string values, search values found both on and beyond the first displayed page, and verify exact matches and source positions; test an empty result, invalid regex, read failure, and cancellation.

### Tests for User Story 1

- [ ] T003 [P] [US1] Add unit tests in `test/search.test.js` for numeric Equal, Greater than, and Lower than comparisons; case-sensitive substring regular expressions; invalid patterns; and empty result behavior.
- [ ] T004 [P] [US1] Add worker tests in `test/searchWorker.test.js` for evaluating batches in order and terminating evaluation on cancellation.

### Implementation for User Story 1

- [ ] T005 [US1] Implement numeric and string matching and pre-scan input validation in `src/search.js`; enforce `Search Filter.comparison` and `Search Filter.value` rules for numeric and string types from `data-model.md`, preserving exact integer comparisons and case-sensitive regex substring matching.
- [ ] T006 [US1] Implement the batch evaluator worker in `src/searchWorker.js`, using the validated search primitives from `src/search.js` and supporting termination when a search is canceled.
- [ ] T007 [P] [US1] Add the Search action beside Load page in `media/app.js` and send the active schema and schema revision to the extension when requested.
- [ ] T008 [US1] Create or focus the associated Search webview from `src/extension.js`; populate `Search Session.ownerPanel`, `Search Session.fileIdentity`, `Search Session.schemaRevision`, `Search Session.activeSearchId`, and `Search Session.state` according to `data-model.md`.
- [ ] T009 [US1] Implement bounded full-file scanning and progress, result, completion, cancellation, and error messages in `src/extension.js`; validate the single filter before scanning and stream each match's `Search Result.recordNumber` and `Search Result.values` as defined in `data-model.md`, using the existing page reader and worker.
- [ ] T010 [US1] Implement the single-filter form, progress/cancel controls, empty/error states, and source-ordered result table in `media/search.js` and theme-aware styles in `media/styles.css`; render values using text-only DOM operations.

**Checkpoint**: User Story 1 can be demonstrated independently using the numeric and string filter flow and the first five manual validation scenarios in `quickstart.md`.

---

## Phase 4: User Story 2 - Combine typed filters (Priority: P2)

**Goal**: Add and remove multiple typed filters, combine them using AND/OR precedence, and support ranges, arrays, Boolean values, and enums.

**Independent Test**: Search a fixture with a three-filter expression mixing AND and OR; verify numeric range endpoint choices, array any-element matching, exact Boolean/enum equality, and no type coercion.

### Tests for User Story 2

- [ ] T011 [US2] Add tests in `test/search.test.js` for Between with included/excluded endpoints, invalid and reversed ranges, arrays with matching and empty values, Boolean and enum equality, and mixed AND/OR expressions where AND takes precedence.

### Implementation for User Story 2

- [ ] T012 [US2] Extend `src/search.js` to validate and evaluate every `Search Filter.fieldPath`, `Search Filter.fieldType`, `Search Filter.comparison`, `Search Filter.value`, `Search Filter.upperValue`, `Search Filter.includeLower`, `Search Filter.includeUpper`, and `Search Filter.joinWithPrevious` constraint from `data-model.md`; evaluate the ordered `Search Query` with at least one filter and AND-before-OR precedence.
- [ ] T013 [US2] Extend `media/search.js` with add/remove filter rows and controls appropriate to each field type, including numeric range endpoints and inclusion choices, Boolean selection, enum raw-value input with optional labels, and AND/OR joins.
- [ ] T014 [US2] Validate the complete query against the active schema before starting the scan in `src/extension.js`, and display filter-specific validation errors from the Search webview without starting an invalid search.

**Checkpoint**: User Stories 1 and 2 work independently; run the multi-filter manual validation scenarios in `quickstart.md`.

---

## Phase 5: User Story 3 - Keep search results tied to their file (Priority: P3)

**Goal**: Close the Search tab when its main viewer closes or loads a different file, cancel outstanding work, and focus rather than duplicate an existing Search tab.

**Independent Test**: Open a Search tab, confirm that selecting Search again focuses it, then separately replace the loaded file and close the main viewer; verify that its Search tab closes and no stale results remain.

### Implementation for User Story 3

- [ ] T015 [US3] Complete Search Session lifecycle handling in `src/extension.js`; enforce `Search Session.ownerPanel`, `Search Session.fileIdentity`, `Search Session.schemaRevision`, `Search Session.activeSearchId`, and `Search Session.state` transitions from `data-model.md`, terminating active workers and ignoring stale messages on replacement or disposal.

**Checkpoint**: All user stories meet their independent acceptance criteria, including both owner-tab closure cases.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Document user-facing behavior and validate the integrated feature.

- [ ] T016 [P] Update `README.md` to document opening Search, supported comparisons, filter combinations, whole-file behavior, progress/cancellation, result record positions, and Search-tab lifecycle.
- [ ] T017 Run `npm test` from `package.json` and complete the end-to-end scenarios in `specs/010-record-search/quickstart.md`; fix any failing tests, incorrect statuses, or inconsistent behavior in the corresponding source or media files.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No repository setup task is needed; current project configuration is reused.
- **Foundational (Phase 2)**: Begins after setup review; blocks every user story.
- **User Story 1 (Phase 3)**: Depends on Phase 2.
- **User Story 2 (Phase 4)**: Depends on User Story 1's Search panel, scan, and results flow.
- **User Story 3 (Phase 5)**: Depends on User Story 1's panel and active-search handling; it does not depend on User Story 2.
- **Polish (Phase 6)**: Depends on the desired user stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: Can begin after Phase 2; no dependency on another story.
- **User Story 2 (P2)**: Depends on User Story 1's Search form and scan protocol; adds multi-filter and additional type interactions.
- **User Story 3 (P3)**: Depends on User Story 1's Search panel; can be implemented independently of User Story 2 after User Story 1 completes.

### Within Each User Story

- Add or update automated tests before the corresponding matching implementation.
- Complete filter logic and worker evaluation before wiring the complete scan.
- Create the panel and message protocol before integrating its form and result rendering.
- Validate the active schema and search identifier at the extension boundary; ignore obsolete results.
- Use `data-model.md` as the canonical source for constrained entity fields.

### Parallel Opportunities

- T001 schema-path tests and T007 main-view Search action touch different files and can proceed in parallel after Phase 2 is ready.
- T016 README documentation can proceed in parallel with final integration checks once the behavior is stable.
- User Stories 2 and 3 can be implemented in parallel after User Story 1, provided changes to `src/extension.js` are coordinated and kept in separate edits.

---

## Parallel Example: User Story 1

After Phase 2 is complete, the Search button task can proceed independently from the single-filter tests:

```text
Task: T003 Add numeric and string filter tests in test/search.test.js
Task: T007 Add the main viewer Search action in media/app.js
```

Complete the test and button work before implementing the matching worker, search panel, scan orchestration, and UI integration tasks.

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 2 shared schema discovery.
2. Complete Phase 3 for a single numeric or string filter, whole-file scan, results, and cancellation.
3. Validate User Story 1 using `test/search.test.js`, `test/searchWorker.test.js`, and the corresponding manual scenarios in `quickstart.md`.
4. Stop for review/demo before adding multiple filters and advanced field types.

### Incremental Delivery

1. Deliver User Story 1 as the MVP.
2. Add User Story 2's multiple filters, ranges, arrays, Boolean and enum comparisons.
3. Add User Story 3's owner-panel lifecycle safeguards.
4. Update the README and run the complete automated and manual validation.

## Notes

- `[P]` marks tasks that can run in parallel without editing the same file or depending on incomplete work.
- `[US1]`, `[US2]`, and `[US3]` map to the prioritized stories in `spec.md`.
- Every task names the file or files to change; constrained fields cite their canonical `data-model.md` entity and field.
- Existing page bounds apply per read; the implementation must not introduce a smaller whole-file limit.
