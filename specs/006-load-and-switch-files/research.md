# Research: Load and Switch Datalog Files

## Decision 1: Keep the viewer command separate from file selection

**Decision**: The extension command opens the Webview immediately; the Webview's visible **Load datalog file** action opens the one-file local `.dat` picker.

**Rationale**: The command and picker are distinct user actions. Creating the viewer before choosing a file supports reuse and gives the user a persistent place to select or replace a file.

**Alternatives considered**:
- Open the picker as part of the command: rejected because the viewer would not appear until a file is selected and users could not use its in-view load action.
- Add a separate command for each file operation: rejected because the requested workflow is centered on one reusable viewer.

## Decision 2: Stage candidate files before replacing the active file

**Decision**: Open the selected file and resolve its saved type, metadata suggestion, or manual schema before switching the panel's active Datalog and file URI.

**Rationale**: Candidate opening and sidecar reading can fail. Keeping active state untouched until validation succeeds ensures that cancellation or failure does not replace a working file with partial state.

**Alternatives considered**:
- Clear the current file immediately when the picker opens: rejected because cancellation and failed loads would discard usable state.
- Replace the file URI before parsing the candidate: rejected because parse failures could leave the panel pointing at an unusable file.

## Decision 3: Block a new picker during page reads and exports

**Decision**: Disable the Webview's load action while a page read or export is active, and enforce the same guard in the extension host before opening another picker.

**Rationale**: The user chose to wait until a page read finishes before beginning another file selection. The host-side guard protects against messages that arrive outside the expected UI state. Export is already specified as conflicting work.

**Alternatives considered**:
- Open the picker and wait after selection: rejected by the clarification that selection itself must be blocked during the read.
- Cancel an in-flight page read: rejected because the selected behavior is to let it finish.

## Decision 4: Wait for active reads before releasing the old file handle

**Decision**: On successful replacement, finish active reads using the previous Datalog before closing its handle.

**Rationale**: A file handle must remain valid while a page read is consuming it. Waiting preserves resource safety and prevents errors caused by closing the old handle too early.

**Alternatives considered**:
- Close the previous handle immediately after selecting the new file: rejected because active reads may still depend on it.
- Keep every replaced file open until panel disposal: rejected because it retains unnecessary file resources.

## Decision 5: Preserve existing type precedence and local-file boundaries

**Decision**: For each candidate, use its valid saved sidecar first, then its supported metadata suggestion, then the manual root schema; reject non-local files and select only one `.dat` file.

**Rationale**: These are established extension patterns and ensure a replacement carries its own applicable type without changing Datalog contents or adding remote-file behavior.

**Alternatives considered**:
- Reuse the previous file's type when the new file has no definition: rejected because types are file-specific and may decode records incorrectly.
- Support folders, multiple selection, or remote URIs: rejected as outside the specified scope.
