# Feature Specification: Datalog Metadata Type Suggestions

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests to suggest a default record structure and field names from Datalog metadata while retaining the editable manual record type editor.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start from a detected record structure (Priority: P1)

As a user opening a Datalog file with recognizable type metadata, I can start with suggested field names and a nested structure instead of rebuilding the record type manually.

**Why this priority**: Reusing the metadata reduces setup effort and gives the user useful names for interpreting and exporting records.

**Independent Test**: Open a representative file with embedded type metadata and verify that its suggested record fields, names, nested clusters, arrays, and enum labels match the descriptor.

**Acceptance Scenarios**:

1. **Given** a Datalog file with recognized type metadata, **When** it is opened without a saved type, **Then** the editor is prefilled with the suggested structure and names.
2. **Given** metadata describing nested clusters or supported arrays and enums, **When** the suggestion is displayed, **Then** the supported nesting, element type, and available enum labels are represented.

### User Story 2 - Review and customize the suggestion (Priority: P1)

As a user, I can edit a metadata-derived suggestion just like a manually created record type.

**Why this priority**: Metadata provides a starting point, not an immutable interpretation of the user's data.

**Independent Test**: Rename and change a suggested field, load a page, and verify the edited definition is used.

**Acceptance Scenarios**:

1. **Given** a suggested record type, **When** the user changes a field name or type, **Then** the change is accepted by the editor and used for subsequent page loads.
2. **Given** a suggested record type, **When** the user saves it, **Then** it is available as the saved definition on the next open.

### User Story 3 - Continue when metadata cannot be used (Priority: P2)

As a user, I can still open and configure a file when its type metadata is absent, malformed, too large, or unsupported.

**Why this priority**: A type suggestion should help when possible but should not prevent manual use of otherwise readable files.

**Independent Test**: Open files with absent and unsupported descriptors and verify that the file remains available with a manual type editor and an explanatory warning where appropriate.

**Acceptance Scenarios**:

1. **Given** unreadable or unsupported type metadata, **When** the Datalog file is opened, **Then** the file itself remains open and the user can configure a type manually.
2. **Given** both a valid saved type and embedded metadata, **When** the file is opened, **Then** the saved type is selected.

### Edge Cases

- The descriptor contains a type code or structure that is not supported.
- The descriptor is truncated, malformed, recursive, or references a missing type.
- Metadata exceeds the supported parsing size or entry count.
- A recognized descriptor contains a field type that cannot be represented by the editor.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a supported embedded type descriptor is present and no saved type exists, the viewer MUST suggest the corresponding record structure and field names.
- **FR-002**: Suggestions MUST preserve recognized cluster nesting, supported one-dimensional array element types, and available enum labels.
- **FR-003**: A suggested type MUST remain editable through the same controls as a manually created type.
- **FR-004**: A valid saved type definition MUST take precedence over a metadata-derived suggestion.
- **FR-005**: Missing, malformed, oversized, or unsupported type metadata MUST NOT prevent an otherwise readable Datalog file from opening.
- **FR-006**: When a type suggestion cannot be made, the viewer MUST allow manual type configuration and explain that the metadata could not be used when an explanatory warning is available.

### Key Entities *(include if feature involves data)*

- **Embedded type metadata**: Type descriptor data associated with the Datalog file.
- **Suggested record type**: An editable record structure and set of field names inferred from recognized metadata.
- **Saved type definition**: A user-authored definition that takes priority over an inferred suggestion.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every recognized descriptor in the supplied representative files produces a suggestion matching its supported field structure and names.
- **SC-002**: Users can edit and load data using metadata-derived suggestions without a separate conversion step.
- **SC-003**: Files with unsupported or invalid type metadata remain openable for manual type configuration.
- **SC-004**: When both a saved definition and a suggestion exist, the saved definition is selected every time.

## Assumptions

- Embedded metadata may describe only types recognized by the current Datalog reader; unsupported types are not guessed.
- Suggestions are starting points and do not replace user verification that field order and types match the data.
- A saved per-file type definition remains the user's authoritative choice until they edit or replace it.
