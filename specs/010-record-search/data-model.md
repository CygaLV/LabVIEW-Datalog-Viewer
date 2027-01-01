# Data Model: Search File Occurrences

Search state is transient and belongs to the main viewer panel that opened the search. It is not written to the Datalog file or a sidecar file.

## Entities

### Search Session

Represents one search webview associated with one main viewer and its currently loaded file.

| Field | Type | Constraints |
|---|---|---|
| ownerPanel | Main viewer panel reference | Exactly one owner; disposed with the owner |
| fileIdentity | Local file identity | Changes when another file is loaded; used to invalidate the previous search |
| schemaRevision | Integer revision | Must match the main viewer's current active record type |
| activeSearchId | Search identifier or empty | At most one active scan per search panel |
| state | `idle`, `running`, `completed`, `canceled`, `failed` | State transitions defined below |

### Search Filter

One typed comparison against a leaf in the active schema.

| Field | Type | Constraints |
|---|---|---|
| fieldPath | String path / path segments | Must resolve to a displayed leaf in the active schema |
| fieldType | Schema type descriptor | Derived from schema, not trusted from webview input |
| comparison | `equal`, `greaterThan`, `lessThan`, `between` | Valid choices depend on field type |
| value | User-entered value | Required; parsed and validated for the selected type |
| upperValue | User-entered value or empty | Required only for numeric `between` |
| includeLower | Boolean | Used only by numeric `between` |
| includeUpper | Boolean | Used only by numeric `between` |
| joinWithPrevious | `and` or `or` | Required for every filter after the first |

### Search Query

An ordered list of one or more Search Filters. The first filter has no join operator. Subsequent operators combine filter expressions using AND-before-OR precedence. The query must contain at least one valid filter before execution.

### Search Result

One decoded source record satisfying the complete query.

| Field | Type | Constraints |
|---|---|---|
| recordNumber | Positive integer | Original one-based position in source file |
| values | Decoded record object | Interpreted with the schema revision associated with the search |

Results are emitted in increasing source record order. Result batches may be displayed while the scan is active; a canceled or failed search must not leave partial or prior rows presented as a completed result.

## Field and Value Semantics

- **Cluster**: Recursively expose its scalar/array descendants as flat-path filter options. A cluster itself is not a scalar comparison.
- **Integer**: Accept signed or unsigned decimal input according to the schema's integer width. Compare I64/U64 decimal strings with exact integer ordering; do not round through JavaScript `Number`.
- **SGL/DBL**: Accept finite numeric input and compare numerically.
- **EXT**: Preserve the reader's decimal string representation. Comparisons must preserve decimal ordering and reject NaN as an ordered comparison; infinity equality is exact. Do not silently coerce to an imprecise binary64 value.
- **String**: `equal` means case-sensitive regular-expression matching anywhere in the value. Invalid patterns fail validation before the scan.
- **Boolean**: Exact equality to `true` or `false`.
- **Enum**: Exact equality to the raw stored integer value; labels are presentation metadata and do not determine equality.
- **Array**: The selected field is one-dimensional and has a scalar element type. A record matches that filter if at least one element matches using the element type's rule. Empty arrays do not match.
- **No coercion**: Values are parsed according to schema and are never converted between distinct field types.

## State Transitions

```text
idle -> running -> completed
                 -> canceled
                 -> failed
completed -> running
canceled  -> running
failed    -> running
any state -> disposed (owner closes or replaces file)
```

- Starting a new search clears prior result rows and assigns a new search identifier.
- A result, progress, completion, cancellation, or error message is applied only if its search identifier and schema revision match the active session.
- Cancellation terminates the evaluator worker and stops further batches; results from an unsuccessful search are cleared.
- Replacing the source file closes the associated search panel and invalidates its search identifier.
