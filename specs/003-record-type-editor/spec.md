# Feature Specification: Editable Record Type

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests to create and edit record types, configure enum labels, rename LabVIEW fields for display and export, save reusable type definitions, and make type and record errors clearly visible.

## Clarifications

### Session 2026-12-20

- Q: When you edit a record type after a page is displayed, what should happen to the rows currently shown? → A: Clear the currently displayed table and require an explicit page reload before showing records decoded with the edited type.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Define and edit a record structure (Priority: P1)

As a user, I can create or adjust the ordered fields of a Datalog record and see the structure represented clearly in the viewer.

**Why this priority**: Record values can only be decoded meaningfully when the user can describe the record's field order and types.

**Independent Test**: Create a record type with nested clusters, scalar fields, and an array, load a page, then rename, add, remove, and change fields and verify the updated structure is used.

**Acceptance Scenarios**:

1. **Given** a record type editor, **When** the user adds, removes, renames, or changes the type of a field, **Then** the visible structure reflects the edit.
2. **Given** a nested cluster, **When** the user adds or edits one of its fields, **Then** the change remains within that cluster and retains the defined field order.
3. **Given** a field renamed by the user, **When** a page is displayed or exported, **Then** the custom name is used and the source Datalog file remains unchanged.
4. **Given** records are displayed, **When** the user changes the record type, **Then** the table is cleared and remains empty until the user explicitly loads a page.

### User Story 2 - Configure enums and save a reusable type (Priority: P1)

As a user, I can configure enum storage and labels and save the record type so that I can reuse it when reopening the same Datalog file.

**Why this priority**: The type structure and enum meanings often need user knowledge that is not otherwise available.

**Independent Test**: Configure an enum's representation and labels, save the record type, reopen the file, and verify that the saved type and labels are restored.

**Acceptance Scenarios**:

1. **Given** an enum field, **When** the user chooses an integer representation and enters optional labels in value order, **Then** displayed values use those labels when available.
2. **Given** a valid edited record type, **When** the user saves and reopens the same Datalog file, **Then** the saved definition is loaded.

### User Story 3 - Understand type errors (Priority: P2)

As a user, I can see clearly when a type definition prevents records from being decoded and can distinguish an error from valid record data.

**Why this priority**: Visible errors help users correct an incorrect field type or ordering instead of trusting partial results.

**Independent Test**: Load a page with an intentionally mismatched type, verify that the table is replaced by a clear error, fix the type, and load successfully.

**Acceptance Scenarios**:

1. **Given** a page decode error, **When** the error is shown, **Then** valid-looking table rows are not left underneath or behind the error.
2. **Given** a successful type save, **When** the save confirmation appears, **Then** it is shown beside the save action and disappears after a short interval.

### Edge Cases

- A cluster contains no fields.
- A user enters an enum representation that is not an integer type.
- A saved definition is malformed or contains an unsupported type.
- Nested clusters become deep or wide enough to challenge the editor's available width.
- A user changes the record type after records have been displayed; the current table is cleared until a page is explicitly loaded with the updated type.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A record type MUST have a top-level cluster whose fields are ordered.
- **FR-002**: Users MUST be able to add, remove, rename, and change the type of fields, including fields nested in clusters.
- **FR-003**: User-defined field names MUST be used for displayed table headings and exported column headings without modifying the source Datalog file.
- **FR-004**: Users MUST be able to configure one-dimensional array element types and enum integer representations.
- **FR-005**: Users MUST be able to provide optional enum labels in value order.
- **FR-006**: Users MUST be able to save a validated record type beside its Datalog file as `<filename>.dat.type.json` and reuse it when reopening that file.
- **FR-007**: An existing saved record type MUST take precedence over a type suggestion from file metadata.
- **FR-008**: Invalid type definitions and record decoding errors MUST be reported clearly; failed page decoding MUST NOT leave stale data presented as the current result.
- **FR-009**: Type editing MUST remain usable when the record type grows, and the record table MUST appear below the type editor rather than overlapping it.
- **FR-010**: Save success feedback MUST appear near the save action and disappear after a short interval.
- **FR-011**: When the user changes the record type after records have been displayed, the viewer MUST clear the current table and MUST NOT display records again until the user explicitly loads a page with the updated type.

### Key Entities *(include if feature involves data)*

- **Record type**: The named, ordered structure used to interpret each record.
- **Field**: A user-editable name and supported type, optionally containing nested fields or enum labels.
- **Saved type definition**: A reusable record type associated with one Datalog file.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can add, remove, rename, and change fields at both top-level and nested cluster levels.
- **SC-002**: Reopening a file with a valid saved definition restores its field names, order, types, enum representations, and labels.
- **SC-003**: A failed page decode leaves no valid-looking stale table data visible as the latest result.
- **SC-004**: Type editor content and record data remain visually separate without overlap as fields are added.
- **SC-005**: Every displayed and exported leaf field uses the user's current field name.
- **SC-006**: After a record-type edit, no previously displayed rows remain visible, and records appear again only after an explicit page load.

## Assumptions

- The top-level `Record` name is not user-editable; users configure the record's fields.
- Field ordering is significant and must match the value order in each Datalog record.
- Saving a type definition is per Datalog file and does not alter the original data.
