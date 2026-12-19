---

description: "Implementation tasks for Red Cancel Buttons"
---

# Tasks: Red Cancel Buttons

**Input**: Design documents in `specs/001-red-cancel-buttons/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/popup-ui.md`, `quickstart.md`

**Tests**: No automated UI tests are requested by the specification. Validate popup appearance and cancellation manually using `quickstart.md`, then run the existing `npm test` suite.

## Phase 1: Setup

**Purpose**: Reuse the existing VS Code Webview and Node test setup; no project initialization or dependencies are required.

No setup tasks are needed.

---

## Phase 2: Foundational

**Purpose**: No shared infrastructure changes are required. The existing Webview, dialogs, stylesheets, and export flow provide the foundation.

No foundational tasks are needed.

---

## Phase 3: User Story 1 - Recognize Cancel actions (Priority: P1) 🎯 MVP

**Goal**: Make Cancel buttons in the current extension-created export popups clearly red and readable in light and dark themes, while keeping the other actions distinguishable.

**Independent Test**: Open the export-format and CSV-delimiter dialogs in light and dark themes. Verify both Cancel buttons are red and readable, while all non-Cancel actions remain distinguishable.

### Implementation

- [X] T001 [P] [US1] Add the shared `cancel` class to the `#cancel-export-layout` and `#cancel-csv-delimiter` buttons in `src/extension.js`, preserving their IDs, labels, order, and all non-Cancel markup.
- [X] T002 [P] [US1] Add a reusable `.cancel` rule in `media/styles.css` using the VS Code input-validation error background, foreground, and border theme variables with the red/white fallbacks from `research.md`; keep the hover treatment red and the keyboard focus indicator visible without changing other buttons.
- [X] T003 [US1] Perform the visual checks in steps 3, 6, and 8 of `specs/001-red-cancel-buttons/quickstart.md`; verify both popups in light and dark themes and confirm their non-Cancel actions remain distinguishable.

**Checkpoint**: Both current popups have a reusable, theme-aware red Cancel treatment that passes the independent visual check.

---

## Phase 4: User Story 2 - Cancel without changing behavior (Priority: P2)

**Goal**: Preserve click and keyboard cancellation so neither popup proceeds with an export after dismissal.

**Independent Test**: In each popup, click Cancel and press Escape in separate runs. Each action closes the dialog and starts no export.

### Validation and implementation if needed

- [X] T004 [US2] Run the click and Escape cancellation checks in steps 4, 5, and 7 of `specs/001-red-cancel-buttons/quickstart.md`; confirm the existing event handlers in `media/app.js` clear the pending selection, close the dialog, and start no export, changing those handlers only if a check exposes a regression.

**Checkpoint**: Both popup dismissal methods close the dialog without starting an export.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Verify the full acceptance path and protect existing export behavior.

- [X] T005 Run `npm test` using the script in `package.json`.
- [X] T006 Complete step 9 of `specs/001-red-cancel-buttons/quickstart.md` to confirm all format and CSV confirmation actions remain unchanged.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks; the existing project setup is reused.
- **Foundational (Phase 2)**: No tasks; the existing Webview infrastructure is sufficient.
- **User Story 1 (Phase 3)**: Starts directly; its two implementation tasks can be done in parallel.
- **User Story 2 (Phase 4)**: Validate after User Story 1 so the cancellation checks exercise the newly red buttons.
- **Polish (Phase 5)**: Depends on both user stories being validated.

### User Story Dependencies

- **User Story 1 (P1)**: Independent; delivers the MVP visual treatment.
- **User Story 2 (P2)**: Its underlying cancellation behavior already exists, but its final UI validation follows User Story 1 to test the red buttons in place.

### Task Dependency Graph

```text
T001 ─┬──> T003 ──> T004 ─┐
T002 ─┤                   ├──> T006
      └──> T005 ──────────┘
```

### Parallel Opportunities

- T001 (Webview markup in `src/extension.js`) and T002 (shared styles in `media/styles.css`) touch separate files and can be implemented in parallel.
- T003 and T004 are manual UI checks and follow the implementation and story order above.
- T005 is the automated regression suite; T006 is the final manual check of non-Cancel actions.

### Parallel Example: User Story 1

Start these independent implementation tasks together:

```text
T001: Add the shared class to both Cancel buttons in src/extension.js
T002: Add the reusable theme-aware .cancel rule in media/styles.css
```

User Story 2 has no parallel implementation task; its validation follows User Story 1.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Implement T001 and T002 in parallel.
2. Complete T003 and verify both dialogs in light and dark themes.
3. Stop to validate the visual requirement independently before proceeding.

### Incremental Delivery

1. Deliver the red Cancel treatment for both dialogs as User Story 1.
2. Validate unchanged click and Escape cancellation as User Story 2.
3. Run the existing suite and verify non-Cancel export actions in the polish phase.

## Notes

- Tasks use the required checkbox, sequential ID, optional parallel marker, story label for story tasks, and explicit repository paths.
- No constrained data fields or new entities are introduced.
- No automated UI-test framework or dependency is added.
