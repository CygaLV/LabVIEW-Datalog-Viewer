# Data Model: Paged Record Browsing

## Datalog File Header

Describes the local file opened by the extension.

| Field | Type | Constraints |
|---|---|---|
| `recordCount` | integer | Non-negative total number of records |
| `indexOffset` | integer | Byte position of the record index; may be zero as a no-index sentinel when `recordCount` is zero |

The record index maps zero-based record positions to byte offsets. Page reads use only the index entries needed for the requested record range and the record data required by that page.

## Page Request

An in-memory request sent by the Webview to the extension host.

| Field | Type | Constraints |
|---|---|---|
| `startRecord` | integer | Zero-based; must be within `[0, recordCount)` |
| `pageSize` | integer | 1–10,000; defaults to 50 in the UI |
| `schema` | record type | Must pass the existing Datalog schema validator |

The reader rejects non-integer or out-of-range positions and page sizes outside the allowed range. A file with `recordCount = 0` has no valid page request.

## Record Page

A successful decoded page returned to the Webview.

| Field | Type | Constraints |
|---|---|---|
| `rows` | array of decoded records | Non-empty; contiguous records beginning at `startRecord` |
| `startRecord` | integer | Zero-based position of the first row |
| `recordCount` | integer | Total records in the source file |
| `hasPrevious` | boolean | True when `startRecord > 0` |
| `hasNext` | boolean | True when `startRecord + rows.length < recordCount` |

The page contains no more than the requested row count or 8 MiB of record bytes, whichever limit is reached first. If the byte limit shortens the page, the next page begins at `startRecord + rows.length`. The first record exceeding 8 MiB fails the request.

The UI displays each row as `startRecord + rowIndex + 1`; the one-based identifier is presentation-only and is not inferred as a date or timestamp.

## Navigation State

The Webview retains the start positions of visited pages so **Previous** returns to the prior displayed page, including when a byte-limited page contains fewer rows than requested.

- **Next** is enabled only when the returned page has more records after it.
- **Previous** is enabled only when the returned page begins after record zero.
- The displayed range and total use the page response; the next start position advances by the actual number of rows returned.

## Empty and Error States

- A valid file with `recordCount = 0` replaces any previously displayed file type and page data, displays a red “No records” status in the page-status field, and disables page loading and both navigation controls; no page request is sent.
- An invalid page size, out-of-range start, oversized first record, or decode failure produces a visible error instead of a partial page.
- A failed request replaces any previous table contents so stale rows are not presented as the requested result.
