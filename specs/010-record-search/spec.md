# Feature Specification: Search File Occurrences

**Feature Branch**: `Search`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User requests to search the loaded file for matching occurrences by adding typed filters, combining them with AND/OR, viewing matching records and their original file positions, and closing the search tab when its main file tab is closed or replaced.

## Clarifications

### Session 2026-12-25

- Q: When several filters are joined with AND and OR, how should the join order determine which records match? → A: AND is evaluated before OR (Option A).
- Q: Which kinds of fields should users be able to search besides numbers, strings, and arrays of those values? → A: Every field type displayed by the main viewer, with comparisons appropriate to its type (Option C).
- Q: How should a regular-expression filter compare a string value? → A: Case-sensitive; the pattern can match anywhere in the value (Option A).
- Q: If searching a large file takes noticeable time, what should the search tab let users do? → A: Show search progress and let the user cancel (Option A).
- Q: What is the largest file the search should be expected to handle? → A: Any file currently loadable.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Search a loaded file (Priority: P1)

As a user, I can open a search tab from a loaded file, define a filter, and inspect every matching record from that file.

**Why this priority**: Finding matching occurrences across a file is the core value of this feature.

**Independent Test**: Load a file with known numeric and string values, search for selected values, and verify that the results contain exactly the expected records.

**Acceptance Scenarios**:

1. **Given** a file is loaded in the main viewer, **When** the user selects Search, **Then** a distinct search tab opens for that file.
2. **Given** a numeric field is selected, **When** the user enters a valid number and runs an Equal, Greater than, or Lower than filter, **Then** only records satisfying that comparison appear.
3. **Given** a string field is selected, **When** the user enters a valid regular expression and runs the search, **Then** records whose field value matches the expression appear.
4. **Given** matching records exist anywhere in the file, **When** the user runs the search, **Then** matching records from beyond the currently displayed page are included.
5. **Given** a search has no matches, **When** it completes, **Then** the search tab clearly reports that no records matched.
6. **Given** a previous search displayed results, **When** a later search fails while reading the file, **Then** the previous results are cleared and an explicit error is shown.
7. **Given** a search is still running, **When** the user cancels it, **Then** the search stops, reports that it was canceled, and does not present partial results as a completed search.

### User Story 2 - Combine typed filters (Priority: P2)

As a user, I can add multiple filters and combine them to narrow or broaden the set of matching records.

**Why this priority**: Combined filters let users express searches more specific than a single field comparison.

**Independent Test**: Search a fixture with known values using multiple numeric and string filters, both logical operators, range boundaries, and an array field; verify the result set against the expected boolean conditions.

**Acceptance Scenarios**:

1. **Given** the user adds multiple filters, **When** each filter has a valid field, value, comparison, and logical operator, **Then** the search returns records satisfying the combined conditions.
2. **Given** a numeric field uses Between, **When** the user sets lower and upper values and chooses whether each boundary is included, **Then** records at the boundaries are included or excluded as selected.
3. **Given** an array field is selected, **When** at least one array element satisfies the filter, **Then** its containing record matches.
4. **Given** a regular expression or numeric input is invalid, **When** the user attempts to search, **Then** the invalid filter is identified and no search is run.
5. **Given** another displayed field type is selected, **When** the user searches for a value of that same type, **Then** only records with an exactly equal value match.

### User Story 3 - Keep search results tied to their file (Priority: P3)

As a user, I can rely on the search tab being associated with the file that was searched and not remain open with stale results after that file is closed or replaced.

**Why this priority**: Closing dependent search tabs prevents results from being mistaken for results from a different file.

**Independent Test**: Open a search tab, then separately replace the file in the main viewer and close the main tab; verify that the associated search tab closes in each case.

**Acceptance Scenarios**:

1. **Given** a search tab is open for a file, **When** a new file is loaded in the associated main viewer, **Then** the search tab closes.
2. **Given** a search tab is open for a file, **When** the associated main viewer is closed, **Then** the search tab closes.
3. **Given** a search tab is already open for the current file, **When** the user selects Search again, **Then** the existing search tab is focused rather than an additional tab being opened.

### Edge Cases

- The user attempts to search before adding a filter or while a required filter value is empty.
- A numeric value is malformed, or a Between filter has a lower value greater than its upper value.
- A regular expression is malformed.
- A numeric value equals a lower or upper range boundary and that boundary is excluded.
- An array is empty or none of its elements satisfy the filter.
- Filters combine AND and OR operators; AND is evaluated before OR.
- A search produces no matches or fails while reading the file; prior results must not be presented as the new search results.
- The currently displayed page does not contain any matches, but other parts of the file do.
- A user cancels a search before all records have been checked.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a file is loaded, the main viewer MUST provide a Search button near the Load Page button.
- **FR-002**: Selecting Search MUST open a distinct search tab associated with the currently loaded file. If that file already has an open search tab, the existing tab MUST be focused.
- **FR-003**: The search tab MUST allow users to add and remove any number of filters. Each filter MUST be able to select any data field displayed by the main viewer using its flat path and provide a comparison and value valid for that field's data type. Values MUST NOT be coerced between data types; fields without numeric or string comparison rules MUST use exact, same-type equality.
- **FR-004**: A numeric field MUST support Equal, Greater than, Lower than, and Between comparisons. Equal, Greater than, and Lower than MUST accept one numeric value.
- **FR-005**: A numeric Between filter MUST require lower and upper numeric values and let the user independently include or exclude each boundary. A lower value greater than the upper value MUST be rejected with a clear validation message.
- **FR-006**: A string field MUST offer Equal as its comparison type, interpreted as case-sensitive regular-expression matching anywhere in the field value. Other numeric comparisons MUST NOT be offered for string fields.
- **FR-007**: A filter on an array field MUST match a record when at least one array element satisfies the selected comparison using that element's data-type rules.
- **FR-008**: Filters after the first MUST be combinable with AND or OR. AND MUST take precedence over OR; for example, `A OR B AND C` MUST be evaluated as `A OR (B AND C)`.
- **FR-009**: Running a search MUST evaluate the filters against the entire loaded file, not only the records currently displayed in the main viewer. Search MUST support any file the main viewer can load and MUST NOT impose a smaller file-size limit.
- **FR-010**: Search results MUST display each matching record's values in a table comparable to the main viewer's record table and MUST show that record's original, one-based position in the file. Results MUST retain source-file order.
- **FR-011**: The search tab MUST provide a Search action to apply the current filters, indicate progress while checking the file, and allow the user to cancel a running search. It MUST clearly report when no records match.
- **FR-012**: The search MUST NOT run when a required value is missing, a numeric value is invalid, a regular expression is invalid, or a range is invalid. The user MUST be shown which filter needs correction.
- **FR-013**: If a search fails or is canceled, the search tab MUST show an explicit error or canceled status and MUST NOT present earlier or partial results as the result of the unsuccessful search.
- **FR-014**: Loading a different file in the associated main viewer MUST close its search tab. Closing the main viewer tab MUST also close its associated search tab.

### Key Entities *(include if feature involves data)*

- **Search filter**: A selected field, typed comparison value or range, comparison type, and logical relationship to other filters.
- **Search query**: The ordered collection of filters and their AND/OR relationships.
- **Search result**: A matching source record, its displayed values, and its original one-based file position.
- **Search tab**: A search view associated with one loaded file in the main viewer.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For representative files containing every displayed field type, acceptance tests return 100% of expected matches and zero non-matching records for supported filters.
- **SC-002**: In all search-result tests, 100% of displayed record positions match the records' original one-based positions in the source file, and results remain in source order.
- **SC-003**: Users can complete a three-filter search that uses both AND and OR and correctly identify its matching records.
- **SC-004**: In every tested file-replacement and main-tab-close case, the associated search tab closes and no stale search results remain open.
- **SC-005**: At least 9 out of 10 first-time users can add a filter, run a search, and identify a matching record without assistance.
- **SC-006**: In every cancellation test, the search stops and no partial results are presented as a completed search.
- **SC-007**: For every supported file-size test that the main viewer can load, a completed search evaluates all records in the file.

## Assumptions

- Searches use the complete file associated with the main viewer, rather than only the current page.
- The search supports any file the main viewer can load and does not add a smaller file-size limit.
- Each additional filter's AND/OR choice combines it with the preceding filter expression; standard AND-before-OR precedence applies.
- Regular-expression searches are case-sensitive and match anywhere within the string value.
- Any field displayed by the main viewer is eligible for filtering. Numbers use numeric comparisons, strings use regular-expression matching, and other values use exact, same-type equality.
- Arrays match when any one element satisfies the filter using that element's data-type rules.
- No fixed search completion-time target is imposed; the search tab shows progress and allows cancellation while a search runs.
- A search tab is unique to its associated main viewer and is reused when the user requests Search again for that file.
