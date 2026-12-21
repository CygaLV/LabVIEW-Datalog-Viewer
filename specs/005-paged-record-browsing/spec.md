# Feature Specification: Paged Record Browsing

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests to inspect a configurable number of records at a time, navigate between pages, avoid loading entire files, and clearly report record decoding errors.

## Clarifications

### Session 2026-12-21

- Q: How should a valid empty file appear when it replaces a previously loaded file? → A: Replace the previous file's Record Type and page contents, show a red “No records” status in the page-status field, and disable page loading and navigation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose how many records to inspect (Priority: P1)

As a user, I can choose a page size and load a bounded set of records to inspect.

**Why this priority**: Configurable pages let users inspect the amount of data appropriate to their file and workflow.

**Independent Test**: Load a file using the default page size, change the page size to valid boundary values, and verify the requested records are displayed subject to the page-size cap.

**Acceptance Scenarios**:

1. **Given** a file with records available, **When** the user loads a page without changing the page-size value, **Then** the viewer requests 50 records by default.
2. **Given** a valid page size between 1 and 10,000, **When** the user loads a page, **Then** the viewer displays records beginning at the requested page position.
3. **Given** a valid file containing no records, **When** it replaces a previously loaded file, **Then** the previous Record Type and page contents are replaced, a red “No records” status appears in the page-status field, and page loading and navigation are disabled.

### User Story 2 - Navigate through a file (Priority: P1)

As a user, I can move forward and backward through record pages and see which record range is displayed.

**Why this priority**: Page navigation makes the full file inspectable without requiring a single large load.

**Independent Test**: Browse a multi-page fixture forward and backward and verify record numbers and page controls at the beginning and end.

**Acceptance Scenarios**:

1. **Given** a page with records after it, **When** the user chooses Next, **Then** the following records are displayed and Previous becomes available.
2. **Given** a page after the first page, **When** the user chooses Previous, **Then** the previous record range is displayed.
3. **Given** the first or last page, **When** the user views navigation controls, **Then** the unavailable direction is disabled.

### User Story 3 - See clear page outcomes (Priority: P2)

As a user, I can tell whether a page loaded successfully and see an explicit error if it could not be decoded.

**Why this priority**: Clear status and errors prevent users from mistaking stale or partial rows for current results.

**Independent Test**: Load a valid page, request a page with a mismatched type, and verify the table is replaced by a visible error.

**Acceptance Scenarios**:

1. **Given** a successfully loaded page, **When** it is displayed, **Then** the viewer shows its record range and the file's total record count.
2. **Given** a record exceeds the page byte limit or cannot be decoded, **When** the load fails, **Then** the viewer reports the failure and does not leave stale rows as the current page.

### Edge Cases

- The requested page size is below 1, above 10,000, or not an integer.
- The last page has fewer records than the selected page size.
- A page reaches the 8 MiB read limit before reaching the requested record count.
- A single record exceeds the page byte limit.
- The requested start position is outside the file's record range.
- A valid file contains no records; the viewer replaces any previously loaded Record Type and page contents, shows a red “No records” status in the page-status field, and disables page loading and navigation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The viewer MUST allow the user to select a page size, defaulting to 50 records and accepting integer values from 1 through 10,000.
- **FR-002**: The viewer MUST display pages with their starting record number, total record count, and available previous/next navigation.
- **FR-003**: The viewer MUST allow users to navigate both forward and backward through available pages.
- **FR-004**: The viewer MUST read only the indexed record range needed for the requested page rather than loading the entire Datalog file at once.
- **FR-005**: A page MUST be limited to 8 MiB of record data; it MAY contain fewer records than requested when that limit is reached.
- **FR-006**: If the first record of a page exceeds the page byte limit, the viewer MUST report an explicit error instead of returning a partial record.
- **FR-007**: Failed page decoding MUST clear or replace the prior table contents with a visible error.
- **FR-008**: The record table MUST appear below the record type editor and remain visually separate from it.
- **FR-009**: Each displayed row MUST be identified by its record number; the viewer MUST NOT invent a date or timestamp that is not stored as a record value.
- **FR-010**: When a valid Datalog file containing no records replaces a previously loaded file, the viewer MUST replace the previous Record Type and page contents, display a red “No records” status in the page-status field, and disable page loading and navigation.

### Key Entities *(include if feature involves data)*

- **Record page**: A contiguous range of decoded records and its position in the file.
- **Page size**: The user-selected maximum number of records requested for a page.
- **Navigation state**: The availability of previous or next record pages.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The default page-size value is 50 and valid user-selected values from 1 to 10,000 are accepted.
- **SC-002**: Users can navigate to and from every available record page without skipping record numbers.
- **SC-003**: No page reads more than 8 MiB of record data, and a single record exceeding that limit results in a visible error.
- **SC-004**: A failed request never leaves the previous page presented as the newly requested result.
- **SC-005**: Displayed record identifiers match the one-based positions of those records in the source file.

## Assumptions

- Record positions are shown to users using one-based numbering.
- A file's index provides the record boundaries needed to read a page.
- Page limits bound individual reads; they do not prevent opening a file whose total size is larger than the page limit.
