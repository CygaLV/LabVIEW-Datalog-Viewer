# Feature Specification: User Documentation

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests for a complete README usage guide and screenshots illustrating type editing, export formats, and CSV delimiter selection.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learn the extension's workflow (Priority: P1)

As a new user, I can follow the README to install and launch the extension, load a Datalog file, configure its record type, browse records, and export data.

**Why this priority**: Clear instructions help users reach useful results without prior knowledge of the extension.

**Independent Test**: Give a user only the README and a supported sample file; verify that they can follow the documented workflow through loading and exporting.

**Acceptance Scenarios**:

1. **Given** a user has installed the extension, **When** they follow the README, **Then** they can open the viewer and load or replace a local Datalog file.
2. **Given** the file is loaded, **When** the user follows the type and browsing instructions, **Then** they can review or edit the record type and display a page.
3. **Given** the user wants an output file, **When** they follow the export instructions, **Then** they can distinguish the available formats and choose the appropriate export flow.

### User Story 2 - Understand visual export and naming options (Priority: P2)

As a user, I can see examples of structured and flat XLSX headers, the export format choices, custom CSV delimiter entry, and custom record field names.

**Why this priority**: Screenshots make differences in exported headers and editable field names easier to understand.

**Independent Test**: Review the README on GitHub and verify that each screenshot appears beside an accurate caption and relevant explanation.

**Acceptance Scenarios**:

1. **Given** a user is reading about export formats, **When** they view the README, **Then** the flat and structured header examples are distinguishable.
2. **Given** a user is reading about CSV delimiters or field names, **When** they view the README, **Then** the corresponding interface screenshots are displayed and described.

### Edge Cases

- A screenshot asset is missing or its relative path is incorrect.
- The README describes a feature that has changed or is no longer available.
- CSV's raw, unquoted behavior or delimiter risks are omitted from the export instructions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The README MUST explain how to launch the viewer and load or replace a local Datalog file.
- **FR-002**: The README MUST explain how to review, edit, and save a record type, including field names, nested clusters, arrays, and enum labels.
- **FR-003**: The README MUST explain page sizing, navigation, and the relevant page-size behavior.
- **FR-004**: The README MUST describe Flat (CSV), Flat (XLSX), and Structured (XLSX) exports for both page and file actions.
- **FR-005**: The README MUST explain CSV delimiter choices and explicitly state that CSV fields are written without quotes or escaping and may become misaligned if values contain delimiters or line breaks.
- **FR-006**: The README MUST include correctly linked screenshots showing custom record field naming, export format choices, custom CSV delimiter entry, and flat versus structured XLSX headers.
- **FR-007**: The README MUST accurately document supported data types, known exclusions, and user-relevant read or export limits.
- **FR-008**: The user guide MUST remain focused on end-user use and MUST NOT include removed development or publishing instructions.

### Key Entities *(include if feature involves data)*

- **User guide**: The README's end-user instructions and explanations.
- **Screenshot**: A visual example illustrating an extension control or output format.
- **Export format**: The CSV or XLSX behavior explained in the guide.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can identify the steps to open the viewer, load a file, review its record type, and browse records from the README alone.
- **SC-002**: All four categories of requested screenshots are present and render from repository-relative links.
- **SC-003**: The documented CSV behavior matches the actual raw output and clearly describes delimiter and line-break risks.
- **SC-004**: Every documented export option and supported type matches the current extension behavior.

## Assumptions

- The README is the primary end-user documentation and is written in English.
- Screenshots are maintained as repository assets and referenced with relative paths.
- Documentation changes describe released behavior; they do not promise unimplemented features.

