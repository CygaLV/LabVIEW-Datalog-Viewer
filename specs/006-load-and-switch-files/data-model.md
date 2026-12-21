# Data Model: Load and Switch Datalog Files

## Viewer Session

The Webview panel that may be open before a Datalog file has been selected.

| Field | Type | Constraints |
|---|---|---|
| `initialized` | boolean | True when a Datalog file has been committed as active |
| `loadingFile` | boolean | True while the picker/candidate workflow is active |
| `exporting` | boolean | True while an export prevents file replacement |
| `activePageReads` | set of pending reads | Each read is associated with the file handle it uses |

The **Load datalog file** action is available without an active file. A new selection cannot start while a page read, export, or another load workflow is active.

## Loaded Datalog File

The local file currently supplying record data to the viewer.

| Field | Type | Constraints |
|---|---|---|
| `fileUri` | local file URI | Selected from a single-file `.dat` picker; local scheme only |
| `datalog` | opened Datalog resource | Contains a validated header, file size, and an open file handle |
| `recordCount` | integer | Comes from the active file's header |
| `schema` | record type | Selected from this file's sidecar, metadata suggestion, or manual root schema |
| `currentPage` | record page or undefined | Page belongs only to the current file |
| `pageHistory` | list of positions | Navigation history belongs only to the current file and resets on replacement |

## Candidate Replacement

Temporary state used while preparing a replacement. It does not become active until the file and applicable type are successfully opened/resolved.

| Field | Type | Constraints |
|---|---|---|
| `candidateFileUri` | local file URI | Only one selected `.dat` file |
| `candidateDatalog` | opened Datalog resource | Must be closed if validation fails or the panel is disposed before commit |
| `candidateType` | record type state | Uses the candidate's sidecar, metadata suggestion, or manual fallback |

### State transitions

1. **Idle**: The viewer has zero or one active file and no replacement attempt.
2. **Selecting**: The picker is open; the active file state remains unchanged.
3. **Preparing**: A selected candidate is opened and its type state is resolved; the active file remains unchanged.
4. **Committed**: Candidate becomes active, page/navigation state resets, and the previous handle is closed after its active reads finish.
5. **Cancelled or failed**: Candidate resources are discarded/closed; the previous active file and displayed state remain unchanged; errors are reported for failures.

## File State

All file-specific presentation state—file name, count, type, displayed page, and navigation history—must correspond to the same committed `Loaded Datalog File`. A replacement commit resets prior page and navigation state.
