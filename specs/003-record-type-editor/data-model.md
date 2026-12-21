# Data Model: Editable Record Type

## Record type schema

The schema is a validated recursive description used to decode each ordered Datalog record.

| Entity | Fields and constraints |
|---|---|
| Record type | Root `name` is `Record`; root `type` is `cluster`; contains an ordered `fields` list; root name is not user-editable. |
| Field | Non-empty `name`; `type` is a reader-supported scalar, enum, cluster, or array. Field order is significant. |
| Cluster field | `type: cluster`; contains an ordered list of child fields. Nested depth is bounded by the existing validator. |
| Scalar field | One supported scalar type: Boolean, string, signed/unsigned 8-, 16-, 32-, or 64-bit integer, SGL, DBL, or supported EXT. |
| Enum field | `type: enum`; integer storage representation and optional ordered string labels. |
| Array field | `type: array`; one-dimensional array whose element type is a supported scalar, including enum; nested arrays and cluster elements are unsupported. |
| Saved type definition | JSON serialization of a validated record type schema stored beside its Datalog file as `<filename>.dat.type.json`. |

The canonical supported type and validation rules are shared with [spec 002](../002-datalog-record-reading/spec.md) and implemented by `src/datalog.js`. A saved schema takes precedence over a metadata suggestion; metadata is used when no saved schema exists.

## Displayed page state

A displayed page is a transient snapshot, not persisted user data.

| Entity | Fields and constraints |
|---|---|
| Page request | `schema` snapshot, `schemaRevision`, non-negative `startRecord`, and valid `pageSize` bounded by the existing page limit. |
| Displayed page state | `schemaRevision` and `schema` identify the decode definition; `rows`, `startRecord`, `recordCount`, `pageSize`, `hasPrevious`, and `hasNext` describe the visible result. Navigation and page export are available only while this state is current. |

| State | Contents | Transition |
|---|---|---|
| No current page | No displayed rows; page navigation and page export unavailable. | File initialization or any schema edit. |
| Page loading | Explicit load request with a schema snapshot, page start, page size, and schema revision. | Load success or decode error. |
| Page displayed | Decoded `rows`, page range, navigation state, and the schema snapshot/revision used to decode them. | Any schema edit clears this state; another explicit load may replace it. |
| Decode error | Clear table plus visible error; no stale rows remain as the latest result. | User corrects the type and explicitly loads a page. |

If a schema revision changes while a page read is in progress, its result is discarded and cannot become the displayed page or page-export source.
