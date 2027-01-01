# Research: Search File Occurrences

## Decision 1: Reuse the indexed reader and scan in bounded batches

- **Decision**: Iterate through the loaded Datalog file using the existing `readPage` function, advancing by the number of records actually returned. Use bounded page reads rather than loading the full file or all records into memory.
- **Rationale**: `src/datalog.js` already validates indexed record boundaries, limits a page to 8 MiB and 10,000 records, decodes rows using a supplied schema, and returns source-position metadata. Reusing it keeps search aligned with how the main viewer reads files and avoids a second binary parser. A record exceeding the existing page byte limit remains an explicit read error, as it is for page loading.
- **Alternatives considered**: Read the whole file into memory (does not scale to all currently loadable files); add a separate search-specific Datalog parser (duplicates format validation and risks behavioral drift).

## Decision 2: Isolate filter matching in a cancellable worker

- **Decision**: Evaluate each decoded page batch in a Node worker thread. The extension host reads and decodes a bounded batch, sends it with validated filters to the worker, and forwards matching rows to the search webview. Canceling a search terminates its worker and invalidates the search operation.
- **Rationale**: Regular expressions are user-supplied and a match can take unpredictable time. Worker isolation prevents a slow expression from freezing the extension host and permits termination. Batches allow progress reporting, bounded message sizes, and cancellation between reads.
- **Alternatives considered**: Run all matching on the extension host (simpler but may block VS Code and delay cancellation); move parsing and file access into a worker (duplicates or relocates existing reader responsibilities); add a third-party regex engine (adds licensing and version-approval work contrary to the current scope).

## Decision 3: Keep search in a separate webview panel owned by its main viewer

- **Decision**: Create a distinct search `WebviewPanel` next to the main viewer. Keep one panel per main panel, focus it when Search is requested again, and dispose it when the owning main panel closes or loads a replacement file.
- **Rationale**: The user explicitly requested a distinct VS Code tab. `src/extension.js` already owns webview creation and disposal, and its file-load path provides the authoritative point to invalidate search state and close the dependent panel.
- **Alternatives considered**: Put search in a view within the main webview (does not create a distinct VS Code tab); create an unowned standalone panel (cannot reliably enforce the requested lifecycle).

## Decision 4: Define comparisons from the decoded schema type

- **Decision**: Build selectable flat-path leaves from the active schema. Use numeric comparisons for numeric fields, case-sensitive regular-expression matching for strings, exact same-type equality for other scalar values, and any-element semantics for arrays. Compare integer decimal strings without converting them to imprecise JavaScript numbers; compare enums by their raw stored value.
- **Rationale**: The reader returns I64/U64 values as decimal strings and enum values as `{ enumValue, label }`, while clusters and arrays are nested. Schema-aware evaluation preserves numeric precision and makes each selected field's accepted comparison explicit.
- **Alternatives considered**: Infer field type from row values (ambiguous for empty arrays and risks precision loss); stringify all values and compare lexically (incorrect numeric ordering and cross-type matches).

## Decision 5: Use current VS Code/webview messaging and no new packages

- **Decision**: Reuse the extension's existing `postMessage` / `onDidReceiveMessage` protocol and theme-aware webview CSS. Send explicit progress, result-batch, completion, cancellation, and error messages. Add no third-party package.
- **Rationale**: The current viewer and file export already establish the panel/webview boundary and status reporting conventions. Keeping messages explicit makes lifecycle and error handling testable and avoids new licensing or migration work.
- **Alternatives considered**: Add a separate UI framework or progress dependency (unnecessary for a webview form/table); use only a VS Code notification progress dialog (does not provide the requested in-tab filter controls and results).

## Resolved Technical Questions

- **Whole-file scope**: All records are scanned by successive bounded reads; no smaller search-specific file-size cap is introduced.
- **AND/OR combination**: AND binds more tightly than OR.
- **String patterns**: Case-sensitive regular expressions match anywhere within the string.
- **Cancellation**: The UI reports progress and offers cancellation; the worker can be terminated and the scan stops at the next bounded-read boundary.
- **Persistence**: No filter or result data is saved; loading another file or closing the main viewer closes the search panel.
