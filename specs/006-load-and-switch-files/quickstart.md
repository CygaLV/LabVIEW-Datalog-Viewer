# Quickstart: Validate Loading and Switching Datalog Files

## Prerequisites

- Node.js and npm installed
- VS Code meeting the extension's declared engine requirement
- Two valid local `.dat` files with distinct record counts or type definitions
- An invalid/non-Datalog file and, if available, a file with metadata or sidecar errors

## Automated regression check

From the repository root, run:

```sh
npm test
```

Expected result: all reader, schema, and export regression tests pass.

## Manual Extension Development Host validation

1. Launch the extension command. Verify the viewer opens before any file is selected and shows **Load datalog file**.
2. Load a valid `.dat` file. Verify its name, record count, and applicable type state are displayed; load a page if needed to establish page state.
3. Use **Load datalog file** to select a second valid file. Verify its name, count, and type replace the first file's state and that old page rows and navigation history are cleared.
4. With the second file active, open the picker and cancel. Verify its displayed state and loaded page remain unchanged.
5. Select an invalid or unreadable file as a replacement. Verify a visible error appears and the second valid file remains active with its state intact.
6. Attempt to start another file selection while a page read is in progress. Verify the load action is unavailable until the read finishes.
7. Attempt to start another file selection while an export is in progress. Verify replacement is prevented until the export completes.
8. Load a valid file without recognizable metadata or a saved type. Verify manual type configuration is shown; if a sidecar exists, verify it takes precedence over metadata.
9. From a viewer with no active file, cancel the initial picker. Verify the viewer remains open and ready for another load attempt.

Expected result: the viewer is reusable, successful replacements switch all file-specific state together, and cancellation or failure never damages the current active file.
