---
description: "Implementation tasks for LabVIEW Datalog Record Reading"
---

# Tasks: LabVIEW Datalog Record Reading

**Input**: Design documents from `specs/002-datalog-record-reading/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, and `quickstart.md`

**Tests**: No new test-writing tasks are included because the spec does not explicitly request them. Run the existing suite and follow the validation scenarios in `quickstart.md`.

**Organization**: Tasks are grouped by user story and priority to support incremental implementation.

## Phase 1: Setup

**Purpose**: Confirm the existing project structure, test command, and representative inputs.

- [x] T001 Confirm the existing extension setup and reader fixtures in `package.json`, `src/datalog.js`, `src/typeDescriptor.js`, `test/datalog.test.js`, and the repository-root `Example Datalog File*.dat` samples; retain the existing project and dependencies.

---

## Phase 2: Foundational

**Purpose**: Establish schema validation and bounded parsing primitives used by all reader stories.

- [x] T002 Implement shared schema validation and checked value boundaries in `src/datalog.js`; follow `specs/002-datalog-record-reading/data-model.md` definitions for `Record Type Schema.Root`, `Record Type Schema.Field`, `Record Type Schema.Array`, `Record Type Schema.Enum`, `Record Type Schema.EXT`, and `Record Type Schema.Constraints`.

**Checkpoint**: Shared schema validation is available before file parsing and value-type work begins.

---

## Phase 3: User Story 1 - Read supported Datalog records (Priority: P1) 🎯 MVP

**Goal**: Load a supported local Datalog file with a matching schema and display complete records in their source order.

**Independent Test**: In the Extension Development Host, open a representative `.dat` sample with a matching schema; verify displayed rows follow source order. Open a file without the supported signature and verify an explicit error.

### Implementation for User Story 1

- [x] T003 [US1] Parse and validate the local Datalog header and record index in `src/datalog.js`, using the canonical definitions in `specs/002-datalog-record-reading/data-model.md`: `Datalog File.Identity`, `Datalog File.Header`, `Datalog File.Record count`, `Datalog File.Index offset`, `Datalog File.Record index`, and `Datalog File.Constraints`.
- [x] T004 [US1] Read indexed record ranges and decode complete ordered records against the matching schema in `src/datalog.js`; follow `specs/002-datalog-record-reading/data-model.md` definitions for `Record.Identity`, `Record.Byte range`, `Record.Values`, and `Record.Constraints`.
- [x] T005 [US1] Connect the reader to the local-file and page-loading workflow in `src/extension.js`; preserve the file-handle lifecycle defined by `Datalog File.Lifecycle` in `specs/002-datalog-record-reading/data-model.md`, keep reader-facing text in English, and report read failures through the viewer.

**Checkpoint**: User Story 1 can be validated independently with a supported sample file and a matching schema.

---

## Phase 4: User Story 2 - Inspect supported LabVIEW value types (Priority: P1)

**Goal**: Decode supported scalar, cluster, enum, and array values while retaining their intended meanings.

**Independent Test**: Load representative records containing nested clusters, Booleans, arrays, enums, integer and floating-point values, and EXT; verify values and labels match their known contents.

### Implementation for User Story 2

- [x] T006 [P] [US2] Implement supported scalar, cluster, array, enum, and IEEE binary128 decoding in `src/datalog.js`; use the canonical definitions in `specs/002-datalog-record-reading/data-model.md` for `Record Value.Supported scalar types`, `Record Value.Boolean`, `Record Value.Integer`, `Record Value.Array`, `Record Value.EXT`, `Record Value.Enum output`, `Record Type Schema.Array`, `Record Type Schema.Enum`, and `Record Type Schema.EXT`.
- [x] T007 [P] [US2] Parse confirmed embedded type-descriptor nodes into the validated schema shape in `src/typeDescriptor.js`; follow `specs/002-datalog-record-reading/data-model.md` definitions for `Datalog File.Type descriptor`, `Record Type Schema.Field`, `Record Type Schema.Array`, `Record Type Schema.Enum`, `Record Type Schema.EXT`, and `Record Type Schema.Constraints`.
- [x] T008 [P] [US2] Render nested values, arrays, and enum labels with their raw values in `media/app.js`; follow the canonical definitions for `Record Value.Array` and `Record Value.Enum output` in `specs/002-datalog-record-reading/data-model.md`.

**Checkpoint**: User Story 2 can be verified using matching schemas and the representative cluster, enum, and EXT files.

---

## Phase 5: User Story 3 - Read localized strings and preserve integer values (Priority: P2)

**Goal**: Keep accented strings readable and display signed and unsigned 64-bit values without rounding.

**Independent Test**: Decode UTF-8 and Windows-1252 fixtures plus I64/U64 values outside JavaScript's safe integer range; compare displayed text and decimal values to their known source values.

### Implementation for User Story 3

- [x] T009 [US3] Implement strict UTF-8 decoding with the specified Windows-1252 fallback and preserve exact I64/U64 decimal strings through the viewer in `src/datalog.js` and `media/app.js`; follow the canonical definitions of `Record Value.String` and `Record Value.Integer` in `specs/002-datalog-record-reading/data-model.md`.

**Checkpoint**: User Story 3 displays accented legacy strings and exact large integer values.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete reader against its acceptance scenarios and format contract.

- [x] T010 Run `npm test` from the repository root and complete the scenarios in `specs/002-datalog-record-reading/quickstart.md`; resolve any mismatch between `src/datalog.js`, `src/typeDescriptor.js`, `src/extension.js`, `media/app.js`, and the documented contracts.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup; blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational and delivers the MVP reader.
- **User Story 2 (Phase 4)**: Depends on User Story 1's file and record path; its three implementation tasks can then proceed in parallel.
- **User Story 3 (Phase 5)**: Depends on the base decoding and display paths from User Stories 1 and 2.
- **Polish (Phase 6)**: Depends on all user stories.

### User Story Dependencies

- **US1 (P1)**: Starts after Foundational; no dependency on another user story.
- **US2 (P1)**: Extends the record reader delivered by US1.
- **US3 (P2)**: Extends scalar decoding and rendering from US1 and US2.

### Parallel Opportunities

- In US2, T006 (`src/datalog.js`), T007 (`src/typeDescriptor.js`), and T008 (`media/app.js`) touch separate files and can proceed in parallel after US1, using the contracts and schema shape as their shared boundary.
- US1 tasks are sequential because they build on the same reader path; US3 changes files already used by US2 and follows it.

### Parallel Example: User Story 1

No safe task-level parallelism; complete T003, T004, and T005 in order.

### Parallel Example: User Story 2

```text
After US1:
T006 — src/datalog.js value decoders
T007 — src/typeDescriptor.js descriptor parsing
T008 — media/app.js value rendering
```

---

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational tasks (T001–T002).
2. Complete User Story 1 (T003–T005).
3. Validate reading with the supported-signature and record-order scenarios before expanding type coverage.

### Incremental Delivery

1. Deliver the local indexed record-reading path as the P1 MVP.
2. Add the supported type families and embedded descriptor parsing in User Story 2.
3. Complete localized string fallback and exact 64-bit display in User Story 3.
4. Run the full quickstart and existing test suite in T010.
