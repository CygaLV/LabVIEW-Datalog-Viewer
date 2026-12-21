# Research: Paged Record Browsing

## Decision 1: Reuse the indexed random-access reader

**Decision**: Continue using the open local file handle and the Datalog record index to read only the requested index range and page bytes. For a zero-record header, accept index offset zero as the no-index sentinel.

**Rationale**: `src/datalog.js` already reads offsets for the requested range and bounds record data before decoding. A zero-record file has no index entries to read, so its zero offset does not point to an index; accepting the sentinel allows the valid header-only file to load without relaxing non-empty index validation. This meets the bounded-read requirement without introducing a second reader or a whole-file buffer.

**Alternatives considered**:
- Read all record bytes when opening a file: rejected because it scales memory with total file size and conflicts with FR-004.
- Add a separate paging library: rejected because the existing indexed reader provides the required behavior.
- Reject an index-offset value of zero for an empty file: rejected because no index is needed when the record count is zero.

## Decision 2: Preserve both page bounds and contiguous navigation

**Decision**: Keep the current maximum of 10,000 requested records and 8 MiB of record bytes. If the byte limit yields fewer rows than requested, the next page starts immediately after the rows actually returned. If the first record alone exceeds 8 MiB, report an error rather than returning a partial record.

**Rationale**: Record sizes vary, so the byte limit may shorten a page. Advancing by the actual row count preserves contiguous record positions and satisfies the no-skipping criterion.

**Alternatives considered**:
- Always advance by the requested page size: rejected because it skips records when a byte-limited page is short.
- Permit one oversized record: rejected because it breaks the page memory bound and conflicts with FR-006.

## Decision 3: Represent an empty file as a valid empty state

**Decision**: When a valid zero-record file replaces another file, replace the previous file's type and page state, show a red “No records” status in the page-status field, and disable page loading and navigation without attempting a page read.

**Rationale**: An empty file is valid input, not a decoding failure. Replacing the previous UI state prevents old fields or rows from appearing to belong to the new file, and the red status is visible in the same page-status location used for page outcomes.

**Alternatives considered**:
- Leave the prior file's type and data visible: rejected because they could be mistaken for content from the newly opened empty file.
- Show only a total count of zero: rejected because the user clarified that a distinct empty status is required.

## Decision 4: Keep validation and error reporting at both reader and UI boundaries

**Decision**: Retain native number-input validation in the Webview and authoritative integer/range checks in `readPage`. On a failed request, replace the prior table with a visible error and disable unavailable navigation.

**Rationale**: UI validation provides immediate feedback; reader-side validation protects the file-reading boundary from malformed requests. Clearing stale rows prevents old results being mistaken for the failed request.

**Alternatives considered**:
- Trust only browser input validation: rejected because the reader is also called outside the Webview.
- Leave the prior table visible after a failed request: rejected because it can be mistaken for current results.

## Decision 5: Use existing test and Webview validation workflows

**Decision**: Use `npm test` for reader behavior and manual Extension Development Host checks for page controls, empty state, and visible error presentation.

**Rationale**: The repository has Node's built-in test runner for `src/datalog.js`; there is no Webview automation harness. This keeps validation aligned with existing project tooling and adds no test dependency.

**Alternatives considered**:
- Add a browser automation framework for this feature: rejected because it would add tooling solely for a small UI flow; revisit if Webview regressions become frequent.
