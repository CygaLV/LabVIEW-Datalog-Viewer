# Data Model: User Documentation

This feature models the content and assets needed to produce and validate the user guide. It does not introduce application data or runtime storage.

## Entities

### User Guide

- **Location**: Repository-root `README.md`.
- **Language**: English.
- **Purpose**: Help a new user install and launch the extension, load a local Datalog file, configure its record type, browse records, and export data.
- **Required sections**: Open a file, define or edit the record type, browse records, and export.
- **Constraints**: Describe released behavior accurately; remain user-focused; omit development and publishing instructions.

### Guide Section

- **Fields**: Heading, user task, instructions, and any relevant screenshot references.
- **Relationship**: Sections belong to the User Guide and collectively cover the primary user journey.
- **Constraints**: Instructions must be consistent with the user workflow contract and the functional requirements in `spec.md`.

### Screenshot Asset

- **Fields**: Repository-relative path, visual subject, caption, and associated guide section.
- **Required subjects and assets**:
  - Editable record field names — `media/record-type-custom-field-names.png`.
  - Export format choices — `media/export-format-dialog.png`.
  - Custom CSV delimiter — `media/csv-custom-delimiter.png`.
  - Flat and structured XLSX headers — `media/flat-export-header.png` and `media/structured-export-header.png`.
- **Constraints**: Every referenced file must exist, render in the README, and have an accurate description.

### Export Format Description

- **Fields**: Format name, output type, layout, and applicable limitations.
- **Values**: Flat (CSV), Flat (XLSX), and Structured (XLSX).
- **Relationship**: The guide describes the formats offered for page and full-file exports.
- **Constraints**: CSV is written without quotes or escaping; delimiter and line-break content can misalign output. The guide must not promise behavior outside the released implementation.

## Relationships and Validation

- The User Guide contains Guide Sections.
- Guide Sections may reference Screenshot Assets and describe Export Formats.
- Screenshot links must resolve relative to the repository root.
- Documented limits, supported types, and export behavior must match the released extension.
