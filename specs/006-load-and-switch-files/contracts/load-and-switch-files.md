# Contract: Load and Switch Datalog Files

## Scope

Internal UI and message behavior between the VS Code Webview and extension host; this is not a public extension API.

## Viewer Command

- Running `datalogReader.open` opens the viewer without opening a file picker.
- The viewer displays a **Load datalog file** action even when no file is active.

## File Picker

- The action opens a picker for one local `.dat` file.
- Non-local URIs and non-file resources are rejected with a visible error.
- Cancelling the picker sends no replacement commit and leaves active file state unchanged.
- The load action is unavailable while a page read, export, or another load is active; the extension host also guards against a conflicting request.

## Replacement Lifecycle

1. Keep the existing file and its displayed state active while preparing a candidate.
2. Open the candidate and resolve its type using this precedence: valid per-file sidecar, supported metadata suggestion, manual type configuration.
3. On failure, report the error and retain the prior active file and UI state.
4. On success, initialize the Webview with the candidate's file name, record count, type, and fresh page/navigation state.
5. Release the old file handle only after reads using it have completed.

## Messages

The Webview sends `loadDatalog` when the user requests a file selection. The extension host responds with the existing load lifecycle messages:

- `fileLoading`: the load workflow is active and file-state controls become inert.
- `init`: a candidate has been committed; contains new file metadata and initial type state.
- `fileLoadFinished`: the load workflow ended; controls are restored.
- `loadFileError`: candidate loading failed; the prior file remains active.

The host may reject `loadDatalog` while a page read or export is active and must not open the picker in that case.
