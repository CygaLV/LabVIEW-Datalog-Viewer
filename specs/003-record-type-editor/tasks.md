---

description: "Implementation tasks for Editable Record Type"
---

# Tasks: Editable Record Type

**Input**: Design documents in `specs/003-record-type-editor/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/record-type-editor.md`, `quickstart.md`

**Tests**: The specification does not request automated UI tests or a TDD workflow. Use the existing `npm test` suite and the manual Webview scenarios in `quickstart.md`.

## Phase 1: Setup

**Purpose**: Reuse the current JavaScript extension, Webview, and Node test setup.

No setup tasks are needed.

---

## Phase 2: Foundational

**Purpose**: The reader, schema validator, extension message channel, and sidecar storage pattern already provide the required foundation.

No foundational tasks are needed.

---

## Phase 3: User Story 1 - Define and edit a record structure (Priority: P1) 🎯 MVP

**Goal**: Let users edit ordered fields, including nested clusters, and ensure displayed records always match the current schema.

**Independent Test**: In the Webview, add, remove, rename, and change top-level and nested fields. Load a page, edit the type again, verify the table and page actions clear, then explicitly load and verify the updated values and headings.

### Implementation

- [X] T001 [US1] Wire field name, type, add, and remove controls to the recursive schema in `media/app.js`, preserving field order and cluster nesting and supporting only the schema forms defined by `Record type.name`, `Record type.type`, `Record type.fields`, `Field.name`, `Field.type`, `Cluster field.type`, `Cluster field.fields`, `Scalar field.type`, `Array field.type`, and `Array field.elementType` in `specs/003-record-type-editor/data-model.md`.
- [X] T002 [US1] On every effective schema edit in `media/app.js`, clear displayed rows and page metadata, reset navigation, and disable page export until an explicit page load, covering `Displayed page state.rows`, `Displayed page state.startRecord`, `Displayed page state.recordCount`, `Displayed page state.pageSize`, `Displayed page state.hasPrevious`, and `Displayed page state.hasNext` as defined in `specs/003-record-type-editor/data-model.md`.
- [X] T003 [US1] In `src/extension.js` and `media/app.js`, invalidate the host's current-page export snapshot and attach a schema revision to page requests/results so responses for an earlier revision cannot repopulate the UI; implement the `Page request.schema`, `Page request.schemaRevision`, `Page request.startRecord`, `Page request.pageSize`, `Displayed page state.schema`, and `Displayed page state.schemaRevision` contract in `specs/003-record-type-editor/data-model.md`.

**Checkpoint**: Editing any part of the schema clears the displayed page; only a fresh explicit page load can show records for the new schema.

---

## Phase 4: User Story 2 - Configure enums and save a reusable type (Priority: P1)

**Goal**: Configure enum representations and labels, save a validated schema beside its Datalog file, and restore it on reopen.

**Independent Test**: Configure an enum's representation and ordered labels, save the type, close and reopen the same Datalog file, and verify the schema and labels return while the original Datalog file is unchanged.

### Implementation

- [X] T004 [P] [US2] In `media/app.js`, provide enum representation and optional ordered-label editing, including enum array elements; call the schema invalidation behavior from T002 whenever these values change, following `Enum field.type`, `Enum field.representation`, `Enum field.labels`, `Array field.type`, and `Array field.elementType` in `specs/003-record-type-editor/data-model.md`.
- [X] T005 [P] [US2] In `src/extension.js`, validate and save the current schema to the adjacent `.dat.type.json` sidecar, restore a valid saved definition ahead of metadata suggestions, and surface malformed definitions instead of silently replacing them; follow `Saved type definition.path` and `Saved type definition.schema` in `specs/003-record-type-editor/data-model.md`.

**Checkpoint**: A valid per-file schema, including enum configuration, survives closing and reopening the Datalog file.

---

## Phase 5: User Story 3 - Understand type errors (Priority: P2)

**Goal**: Make invalid definitions and decode failures clear, keep stale rows hidden, and preserve a usable layout as the editor grows.

**Independent Test**: Load a page, trigger a schema/decode error, verify the table is empty and the error is visible, correct the type and reload successfully, then grow the nested editor and confirm it does not overlap the record table.

### Implementation

- [X] T006 [US3] In `src/extension.js` and `media/app.js`, report invalid saved schemas and page decode failures in the appropriate visible error/status area, clear `Displayed page state.rows`, and keep page export unavailable until a successful current-schema load, following `Saved type definition.schema` and `Displayed page state.rows` in `specs/003-record-type-editor/data-model.md`.
- [X] T007 [P] [US3] Adjust the responsive layout in `media/styles.css` so deeply nested or wide field controls remain usable and the record table stays below, not overlapping, the type editor.

**Checkpoint**: Errors are distinguishable from record data, and editing remains usable with larger nested schemas.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the finished feature against the existing regression suite and the end-to-end scenarios.

- [X] T008 Run `npm test` and complete the manual validation scenarios in `specs/003-record-type-editor/quickstart.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks; use the existing project setup.
- **Foundational (Phase 2)**: No tasks; the current reader and Webview infrastructure are sufficient.
- **User Story 1 (Phase 3)**: Starts directly; its field editor, client-side invalidation, and host-side revision protection are sequential.
- **User Story 2 (Phase 4)**: Follows User Story 1 because both stories extend the same schema-editor and extension-host files. Its enum UI and sidecar persistence tasks touch separate files and can run in parallel.
- **User Story 3 (Phase 5)**: Follows the schema and persistence flows; visible error handling and layout styling can proceed in parallel.
- **Polish (Phase 6)**: Depends on the three stories being implemented.

### User Story Dependencies

- **User Story 1 (P1)**: Independent MVP; editing and page invalidation are the core user flow.
- **User Story 2 (P1)**: Depends on the schema editing foundation from User Story 1; persists and restores that schema.
- **User Story 3 (P2)**: Depends on the shared schema and page-state flows from User Stories 1 and 2.

### Task Dependency Graph

```text
T001 -> T002 -> T003 ─┬-> T004 ─┐
                      └-> T005 ─┴─┬-> T006 ─┐
                                   └-> T007 ─┴-> T008
```

### Parallel Opportunities

- T004 (enum controls in `media/app.js`) and T005 (sidecar persistence in `src/extension.js`) are independent after User Story 1.
- T006 (error handling in `src/extension.js` and `media/app.js`) and T007 (layout in `media/styles.css`) touch separate files and can proceed in parallel after User Stories 1 and 2.

### Parallel Example: User Story 2

```text
T004: Configure enum representations and labels in media/app.js
T005: Validate, save, and restore sidecar schemas in src/extension.js
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001, T002, and T003 in order.
2. Verify schema edits clear the current page and stale responses cannot restore it.
3. Stop and validate the core editor independently before adding persistence and error/layout work.

### Incremental Delivery

1. Deliver User Story 1: ordered editing and safe page invalidation.
2. Add User Story 2: enum configuration and per-file schema persistence.
3. Add User Story 3: clear error handling and scalable layout.
4. Run `npm test` and the complete `quickstart.md` validation.

## Notes

- Every task uses the required checkbox, sequential ID, optional parallel marker, story label for story-phase tasks, and explicit repository file paths.
- Tasks cite constrained schema and page-state fields from `data-model.md`.
- The existing validator and reader remain canonical; no new dependencies or Datalog file modifications are planned.
