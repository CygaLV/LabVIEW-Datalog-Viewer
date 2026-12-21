# Quickstart: Validate Paged Record Browsing

## Prerequisites

- Node.js and npm installed
- VS Code meeting the extension's declared engine requirement
- Local Datalog fixtures with multiple records; include an empty file and byte-limit fixtures if available

## Automated regression check

From the repository root, run:

```sh
npm test
```

Expected result: reader, page-boundary, CSV, and XLSX tests pass.

## Manual Webview validation

1. Launch the extension in an Extension Development Host and open a multi-record Datalog file.
2. Verify the page-size input defaults to `50`, load the first page, and confirm the displayed range and total count.
3. Use page sizes `1` and `10,000`; verify valid requests display the correct contiguous records. Try `0`, `10,001`, and a fractional value; verify the browser rejects invalid input before a request is sent.
4. Navigate forward and backward across several pages. Confirm record numbers are one-based and no record is skipped; verify Previous is disabled on the first page and Next on the last.
5. If a fixture reaches the 8 MiB page limit, verify the page may contain fewer rows than requested and the next page starts at the next undisplayed record.
6. With a different file's Record Type and page visible, open a valid Datalog file containing zero records. Verify the prior type and page are cleared, a red “No records” message appears in the page-status field, and page loading, Previous, and Next are disabled.
7. With rows displayed, request a page that fails decoding or whose first record exceeds the 8 MiB page limit. Verify the prior table is replaced by a visible error, with no partial row presented as current data.
8. Correct the record type or open a valid fixture and load a page again. Verify normal page display and navigation recover.
9. Verify the record table remains below the type editor and the table can scroll independently for wide or long results.

Expected result: page reads remain bounded, navigation is contiguous, empty files replace previous file state with a clear status, and failed requests never present stale rows as the current page.
