# Feature Specification: Multi-Format Record Export

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests to export the current page or entire Datalog file, retain flat XLSX, add recursive structured XLSX headers, and offer raw flat CSV with a user-selected delimiter.

## Clarifications

### Session 2026-12-21

- Q: How should each enum value appear in CSV and XLSX exports? → A: In one cell, show the label followed by the numeric value (for example, `North (2)`); if no label is available, show only the numeric value.
- Q: What should happen if an XLSX export exceeds a row, column, or cell-length limit? → A: Cancel the export, clearly report the limit, and leave no partial destination file.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Export a page or the complete file (Priority: P1)

As a user, I can export only the currently displayed page or all records in the loaded Datalog file.

**Why this priority**: Users need both a quick export of inspected records and a complete export for further analysis.

**Independent Test**: Export one displayed page and a multi-page file, then verify the row counts and record numbers in the resulting files.

**Acceptance Scenarios**:

1. **Given** a page has been loaded, **When** the user chooses Export page, **Then** only the displayed records are exported using the type used to load that page.
2. **Given** a file and valid current record type are loaded, **When** the user chooses Export file, **Then** all records are exported.
3. **Given** no page has been loaded, **When** the user views Export page, **Then** the action is unavailable.

### User Story 2 - Choose the export representation (Priority: P1)

As a user, I can choose the flat CSV, flat XLSX, or structured XLSX representation for either export action.

**Why this priority**: Different downstream tools and users need either simple delimited data or a workbook that preserves the record hierarchy.

**Independent Test**: Export the same records in all three formats and compare their columns, data values, file extensions, and structured headers.

**Acceptance Scenarios**:

1. **Given** either export action is selected, **When** the format dialog appears, **Then** it offers Flat (CSV), Flat (XLSX), and Structured (XLSX).
2. **Given** Flat (XLSX) is selected, **When** the workbook is opened, **Then** it has one header row with dotted names for nested cluster fields.
3. **Given** Structured (XLSX) is selected, **When** the workbook is opened, **Then** recursive cluster headers group their descendant columns with merged cells where possible.
4. **Given** a cluster has no leaf fields, **When** Structured (XLSX) is exported, **Then** the empty cluster is omitted from the header.

### User Story 3 - Export raw CSV with a chosen delimiter (Priority: P2)

As a user, I can choose a supported CSV delimiter and understand the consequences of raw, unescaped output.

**Why this priority**: Delimiter choice lets users match their target data workflow without imposing spreadsheet-specific quoting behavior.

**Independent Test**: Export using tabulation, comma, semicolon, and a custom single character; verify that output is joined using that character and contains no quoting or escaping.

**Acceptance Scenarios**:

1. **Given** Flat (CSV) is selected, **When** the delimiter dialog appears, **Then** it offers tabulation, comma, semicolon, and a custom character.
2. **Given** a valid delimiter is selected, **When** the CSV is written, **Then** fields are joined by that delimiter without quoting or escaping values.
3. **Given** a custom delimiter is selected, **When** the user enters anything other than one character allowed by the dialog, **Then** the export is not started and the input is reported as invalid.
4. **Given** a value contains the chosen delimiter or a line break, **When** the user exports raw CSV, **Then** the output remains unescaped and the format dialog has explained that columns or rows may not line up.

### Edge Cases

- A structured header contains clusters at different depths or empty clusters.
- A page export uses a different schema from the user's current unsaved edits.
- A value or field name contains the selected CSV delimiter or a line break.
- An array contains values separated by commas while comma is also selected as the CSV delimiter.
- An XLSX export exceeds spreadsheet row, column, or cell-size limits; the export fails with a clear error and leaves no partial destination file.
- The user cancels format selection, delimiter selection, or destination selection.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Both **Export page** and **Export file** MUST offer Flat (CSV), Flat (XLSX), and Structured (XLSX).
- **FR-002**: Export page MUST export only the currently displayed page using the record type associated with that page.
- **FR-003**: Export file MUST export every record in the loaded file using the current record type.
- **FR-004**: Flat XLSX MUST use a single header row and dot-separated nested cluster paths.
- **FR-005**: Structured XLSX MUST show cluster hierarchy recursively, merge cluster headings across descendant columns, vertically merge leaf headings where possible, and omit empty clusters.
- **FR-006**: CSV export MUST ask the user to select tabulation, comma, semicolon, or one custom character.
- **FR-007**: CSV export MUST write field names and values raw, without quotes or escaping, and MUST warn that embedded delimiters or line breaks can disrupt row or column alignment.
- **FR-008**: A custom CSV delimiter MUST be exactly one character and MUST NOT be a quote or line break.
- **FR-009**: Arrays MUST be represented as comma-separated values within one field; each enum value MUST be written in one cell as its available label followed by its raw numeric value in parentheses (for example, `North (2)`), or as the raw numeric value alone when no label is available.
- **FR-010**: Exported output MUST include a record number as its first column and use a local destination selected by the user.
- **FR-011**: XLSX exports MUST provide a `Records` worksheet; CSV exports MUST use a `.csv` extension, and XLSX exports MUST use `.xlsx`.
- **FR-012**: Cancelling any export choice or destination MUST stop that export without creating a partial output file.
- **FR-013**: If an XLSX export exceeds a supported row, column, or cell-size limit, the export MUST fail with a clear error and MUST NOT leave a partial destination file.

### Key Entities *(include if feature involves data)*

- **Export scope**: Either the currently displayed page or all records in the loaded file.
- **Export format**: Flat CSV, Flat XLSX, or Structured XLSX.
- **CSV delimiter**: The one-character separator chosen to join fields in a raw CSV file.
- **Exported record**: A record number and its leaf values arranged according to the selected format.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Both export actions offer the same three formats.
- **SC-002**: Page exports contain exactly the displayed page's records; file exports contain all records in the source file.
- **SC-003**: Structured XLSX headers represent every non-empty cluster level and merge cells across descendant columns.
- **SC-004**: CSV output contains the selected delimiter and no automatic quoting or escaping.
- **SC-005**: Users can identify CSV delimiter risks before confirming the delimiter and starting the export.

## Assumptions

- Flat XLSX retains typed spreadsheet cells, while CSV is raw delimited text.
- Users are responsible for selecting a delimiter that does not occur inside their field names or values when they need aligned CSV columns.
- Array elements remain comma-separated; users exporting arrays should avoid comma as the CSV field delimiter.
- Exported rows preserve the record order of the source file.

