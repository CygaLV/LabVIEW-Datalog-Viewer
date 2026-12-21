# Data Model: Multi-Format Record Export

## Export Request

Represents one user-initiated export.

| Field | Type | Constraints and source |
|---|---|---|
| `scope` | `page \| file` | `page` exports the displayed page; `file` exports all records in the loaded file. [FR-002](./spec.md#functional-requirements), [FR-003](./spec.md#functional-requirements) |
| `format` | `csv \| flat-xlsx \| structured-xlsx` | All three formats are available for both scopes. [FR-001](./spec.md#functional-requirements) |
| `schema` | Validated Datalog record schema | Page exports use the schema associated with the displayed page; file exports use the current record type. [FR-002](./spec.md#functional-requirements), [FR-003](./spec.md#functional-requirements) |
| `delimiter` | Optional string | Required only for CSV; one character, not a quote or line break. [FR-006](./spec.md#functional-requirements), [FR-008](./spec.md#functional-requirements) |
| `destination` | Local filesystem path | Selected by the user; canceled selection stops the export without a partial output. [FR-010](./spec.md#functional-requirements), [FR-012](./spec.md#functional-requirements) |

## Exported Record

One record in source order.

| Field | Type | Constraints and source |
|---|---|---|
| `recordNumber` | Integer | First output column; identifies the source record. [FR-010](./spec.md#functional-requirements) |
| `values` | Ordered leaf values | Cluster values are flattened for flat formats; structured XLSX retains recursive cluster structure in its header. [FR-004](./spec.md#functional-requirements), [FR-005](./spec.md#functional-requirements) |

### Value serialization

- Arrays are comma-separated within a single output field. [FR-009](./spec.md#functional-requirements)
- Enum values use `label (raw numeric value)` in one cell; if no label is available, use the raw numeric value alone. [FR-009](./spec.md#functional-requirements)
- CSV field names and values are raw and receive no quoting or escaping. [FR-007](./spec.md#functional-requirements)
- Flat XLSX uses one header row with dotted nested field names. [FR-004](./spec.md#functional-requirements)
- Structured XLSX groups descendant columns with recursive cluster headings, merges headings where possible, and omits empty clusters. [FR-005](./spec.md#functional-requirements)

## Export Lifecycle

`choosing-format` → optionally `choosing-delimiter` → `choosing-destination` → `writing-temporary-output` → `completed`.

- Canceling a format, delimiter, or destination choice ends the request without a partial destination file. [FR-012](./spec.md#functional-requirements)
- A CSV delimiter that is not one permitted character is rejected before writing. [FR-008](./spec.md#functional-requirements)
- An XLSX row, column, or cell-size limit violation fails with a clear error and leaves no partial destination file. [FR-013](./spec.md#functional-requirements)
- Serialization and record-count failures do not publish the temporary output as the destination.
