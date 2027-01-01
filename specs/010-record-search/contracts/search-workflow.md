# Search Workflow Contract

## Entry point

- The main viewer displays **Search** when a local Datalog file and active record type are available.
- Selecting Search opens or focuses the one search webview associated with that main viewer.
- The main viewer supplies the file identity, record count, and active schema/revision to the search panel. The search panel cannot choose a different file.
- Loading a different file closes the associated search panel. Closing the main viewer closes it as well.

## Filter editor

- A filter selects a leaf field exposed by the active schema, displayed by its flat path.
- Numeric fields offer Equal, Greater than, Lower than, and Between.
- String fields offer Equal, interpreted as a case-sensitive regular expression that can match anywhere in the value.
- Boolean and enum fields offer exact same-type equality. Enum equality uses the raw stored integer value.
- Boolean values are selected as `true` or `false`. Enum filters accept the raw stored integer value; configured labels may be shown for context.
- Arrays offer comparisons for their scalar element type and match if any element matches.
- Each filter after the first joins with AND or OR. AND takes precedence over OR.
- Between requires lower and upper numeric values and separate include/exclude choices for both endpoints.
- Empty filters, malformed numbers, invalid patterns, invalid ranges, or fields not present in the active schema are rejected before scanning. The offending filter is identified.

## Search messages

Messages use the existing extension-host/webview message boundary and are scoped to the owning panel. Every active search message includes a search identifier and the active schema revision; the initial open/focus request supplies the current schema revision.

| Direction | Message purpose | Required data |
|---|---|---|
| Main webview → extension | Open or focus search | Active schema, schema revision |
| Search webview → extension | Start search | Search identifier, schema revision, ordered filters |
| Search webview → extension | Cancel search | Active search identifier |
| Extension → search webview | Search started / progress | Search identifier, records checked, total records |
| Extension → search webview | Result batch | Search identifier, schema revision, matching rows with original zero-based start position |
| Extension → search webview | Search completed | Search identifier, total matches |
| Extension → search webview | Search canceled | Search identifier, canceled status |
| Extension → search webview | Search failed | Search identifier, explicit user-readable error |

The webview derives one-based displayed record numbers from each result batch's source start position. Messages for an obsolete search or schema revision are ignored. Webview data is validated by the extension; UI data is rendered as text, not markup.

## Results and lifecycle

- The scan visits all source records in order, reading bounded pages through the existing Datalog reader.
- A record exceeding the existing 8 MiB page byte bound produces the same explicit read error as main-viewer page loading; search adds no whole-file size cap.
- Progress is reported after each page batch. The user can cancel; the evaluator worker is terminated and no further batches are requested.
- Matching rows are displayed in a table comparable to the main viewer and retain their original file order and one-based record numbers.
- Zero matches produce an explicit empty-results state.
- On cancellation or read/decode failure, partial or previous rows are cleared and the status identifies the outcome.
- A completed search is the only state in which displayed rows are represented as the full result set.

## Error behavior

- Invalid filter inputs identify the filter needing correction and prevent search execution.
- File access, record decoding, or worker failures produce a visible search error; they do not produce success-shaped empty results.
- Search-panel disposal, file replacement, and owner-panel disposal invalidate outstanding identifiers and stop associated work.
