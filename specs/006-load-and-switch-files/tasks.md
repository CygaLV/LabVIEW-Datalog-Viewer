---

description: "Implementation tasks for Load and Switch Datalog Files"
---

# Tasks: Load and Switch Datalog Files

**Input**: Design documents in `specs/006-load-and-switch-files/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/load-and-switch-files.md`, `quickstart.md`

**Tests**: The specification does not request TDD or new automated test cases. Use the existing `npm test` suite and the manual Extension Development Host scenarios in `quickstart.md`.

## Phase 1: Setup

**Purpose**: Reuse the current JavaScript extension, Webview, and Node test setup.

No setup tasks are needed.

---

## Phase 2: Foundational

**Purpose**: Reuse the existing viewer panel, Datalog opener, and sidecar/metadata schema resolver.

No foundational tasks are needed.

---

## Phase 3: User Story 1 - Open the viewer before choosing a file (Priority: P1) 🎯 MVP

**Goal**: Open the viewer without an initial file selection and load one local Datalog file through the visible viewer action.

**Independent Test**: Run the viewer command, verify the empty viewer offers **Load datalog file**, load a local `.dat`, and verify its name, record count, and applicable type are displayed. Cancel the initial picker and verify the viewer remains available.

### Implementation

- [X] T001 [US1] Ensure `datalogReader.open` opens the Webview without invoking the file picker and that the visible **Load datalog file** action is available before a file is active; initialize `Viewer Session.initialized` consistently in `src/extension.js` and `media/app.js` per `specs/006-load-and-switch-files/data-model.md`.
- [X] T002 [US1] Wire the load action to a picker that selects exactly one local `.dat` file in `src/extension.js`; validate `Candidate Replacement.candidateFileUri` and close `Candidate Replacement.candidateDatalog` if the candidate is rejected, using `specs/006-load-and-switch-files/data-model.md`.
- [X] T003 [US1] Resolve the selected file's applicable type and initialize its displayed identity, record count, and type state in `src/extension.js` and `media/app.js`; follow `Candidate Replacement.candidateType` and `Loaded Datalog File.fileUri`, `Loaded Datalog File.datalog`, `Loaded Datalog File.recordCount`, and `Loaded Datalog File.schema` in `specs/006-load-and-switch-files/data-model.md`.

**Checkpoint**: The viewer opens independently, and a user can load one local file or cancel without closing the viewer.

---

## Phase 4: User Story 2 - Replace the loaded file (Priority: P1)

**Goal**: Replace file-specific state atomically while preserving the existing active file when a selection is cancelled or fails.

**Independent Test**: Load a file and a page, then replace it with a different valid file and verify the name, count, type, page, and navigation state belong to the replacement. Cancel a further picker or select an invalid file and verify the active file and its displayed state remain unchanged.

### Implementation

- [X] T004 [US2] Stage and validate a replacement before committing it in `src/extension.js`; on success replace `Loaded Datalog File.fileUri`, `Loaded Datalog File.datalog`, `Loaded Datalog File.recordCount`, `Loaded Datalog File.schema`, `Loaded Datalog File.currentPage`, and `Loaded Datalog File.pageHistory` as defined in `specs/006-load-and-switch-files/data-model.md`, then release the old handle only after its reads finish.
- [X] T005 [US2] Preserve the active file and all its presentation state when the picker is cancelled or candidate loading fails; close any uncommitted `Candidate Replacement.candidateDatalog` and show a visible load error through `src/extension.js` and `media/app.js`, following `specs/006-load-and-switch-files/contracts/load-and-switch-files.md`.
- [X] T006 [US2] Prevent another file selection while `Viewer Session.activePageReads`, `Viewer Session.exporting`, or `Viewer Session.loadingFile` is active by disabling the load action in `media/app.js` and enforcing the same guard before opening the picker in `src/extension.js`, as defined in `specs/006-load-and-switch-files/data-model.md`.

**Checkpoint**: A successful replacement switches all file state together; cancellation, failure, and busy operations cannot damage or conflict with the active file.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete file lifecycle against regression and end-to-end scenarios.

- [X] T007 Run `npm test` and complete the manual Extension Development Host scenarios in `specs/006-load-and-switch-files/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks; use the existing project setup.
- **Foundational (Phase 2)**: No tasks; existing viewer, file opener, and schema resolver are sufficient.
- **User Story 1 (Phase 3)**: Starts directly; viewer creation, picker wiring, and initial file state are sequential.
- **User Story 2 (Phase 4)**: Follows User Story 1 because it replaces state established by the initial load flow.
- **Polish (Phase 5)**: Depends on both stories.

### User Story Dependencies

- **User Story 1 (P1)**: Independent MVP; open the viewer and load a first local file.
- **User Story 2 (P1)**: Depends on the established active-file state from User Story 1.

### Task Dependency Graph

```text
T001 -> T002 -> T003 -> T004 -> T005 -> T006 -> T007
```

### Parallel Opportunities

- No implementation tasks are marked parallel because they share the viewer lifecycle, extension-host state, or Webview message flow.
- The independent reader/export regression suite can run during implementation, but it does not require a separate task because the specification does not request new tests.

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001–T003 to open the viewer and load a first local file.
2. Verify the User Story 1 independent test, including initial picker cancellation.
3. Continue to User Story 2 for safe replacement, cancellation, failure, and busy-state handling.

### Incremental Delivery

1. Deliver User Story 1: viewer-first launch and single local file loading.
2. Add User Story 2: staged file replacement and preservation of the active file on cancellation/failure.
3. Run `npm test` and complete the complete manual quickstart.

## Notes

- Every task uses the required checkbox, sequential ID, user-story label where applicable, and explicit repository file paths.
- Constrained data-model fields are cited by their exact entity and field in implementation task descriptions.
- Existing local-file and type-resolution helpers are reused; no new dependencies or persistent session state are planned.
