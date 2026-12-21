# Record Type Editor Contract

## Schema editing

- The editor represents a `Record` root cluster with ordered fields.
- Users can add, remove, rename, and change supported fields at the top level and inside clusters.
- Enum representations and optional labels are editable; arrays are one-dimensional and contain supported scalar types.
- The source Datalog file is never modified by schema editing or saving.
- Saving validates the schema and writes it beside the local Datalog file as `<filename>.dat.type.json`.
- A valid saved type takes precedence over a metadata suggestion when the same file is reopened.

## Displayed records and schema revisions

- Every effective change to the record type invalidates the displayed page.
- Invalidation immediately clears table rows and page metadata, disables navigation and page export, and clears the extension host's current-page export snapshot.
- The viewer does not automatically decode records after an edit. Only an explicit **Load page** action requests data for the current schema.
- A page result is accepted only if it belongs to the currently loaded file and schema revision. A late result for an earlier revision is discarded.
- A decode failure leaves no rows visible and presents a clear error. A later successful explicit load replaces the error with the current page.

## Error and status behavior

- Invalid saved definitions or unsupported types are reported rather than silently replaced with a success-shaped schema.
- Save success feedback remains beside the save action and disappears after a short interval.
- Editor and table regions remain separate and usable as the schema grows; they do not overlap.
