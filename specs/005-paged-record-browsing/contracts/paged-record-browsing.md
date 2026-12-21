# Contract: Paged Record Browsing

## Scope

This is the internal message and UI contract between the extension's Webview and VS Code extension host. It is not a public extension API.

## Webview Controls

- The page-size number input starts at `50`, accepts integer values from `1` through `10,000`, and uses browser validity reporting before sending a request.
- **Load page** requests the first page.
- **Next** and **Previous** are enabled only when the current page response says the corresponding direction is available.
- A valid file with no records replaces any previously displayed file state, displays a red “No records” status in the page-status field, and keeps page loading and navigation disabled.
- Successful page status displays the one-based record range and total file record count.

## Messages

### Webview to extension host

`loadPage` contains:

| Field | Type | Meaning |
|---|---|---|
| `type` | string | `loadPage` |
| `schema` | record type | Current validated decoding schema |
| `startRecord` | integer | Zero-based first record |
| `pageSize` | integer | Requested row count, from 1 to 10,000 |

The existing Webview/host schema-revision field is retained where present to prevent stale asynchronous results from being displayed.

### Extension host to Webview

`page` contains the decoded `rows`, zero-based `startRecord`, total `recordCount`, `hasPrevious`, and `hasNext`; the existing schema and revision envelope is preserved.

`pageError` contains a user-visible error `message`. It is sent for a failed page request, including an invalid range, a first record larger than the byte limit, or a decoding failure.

## Result Guarantees

- A successful response represents a contiguous page and contains no partial record.
- Page data is bounded to 8 MiB; a page can contain fewer than the requested number of rows if the next complete record would exceed the limit.
- A failed page request replaces the displayed table with an error; prior rows are not left as the current result.
- A zero-record file does not produce a `loadPage` request.
