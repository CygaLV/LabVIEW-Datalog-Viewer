# Quickstart: Validate Red Cancel Buttons

## Prerequisites

- Node.js and npm installed
- VS Code meeting the extension's declared engine requirement (`^1.85.0`)
- A representative Datalog file that can be opened by the extension

## Automated regression check

From the repository root, run:

```sh
npm test
```

Expected result: all existing Node tests pass.

## Manual Webview validation

1. Launch the extension in an Extension Development Host (for example, with VS Code's `F5` launch).
2. Open a representative Datalog file in LabVIEW Datalog Viewer.
3. In a light editor theme, open the export-format dialog from **Export page** or **Export file**. Verify that **Cancel** is clearly red and readable, while all export choices remain distinguishable.
4. Click **Cancel**. Verify that the dialog closes and no export/save operation starts.
5. Reopen the export-format dialog and press **Escape**. Verify the same cancellation result.
6. Reopen the export-format dialog, choose **Flat (CSV)**, and verify that the CSV-delimiter dialog's **Cancel** button is also red and readable.
7. Test both clicking **Cancel** and pressing **Escape** in the CSV-delimiter dialog. Verify that no CSV export/save operation starts.
8. Repeat the visual checks in a dark editor theme.
9. Choose each format and the CSV confirmation action once to verify their appearance and behavior have not changed.

Expected result: every extension-created Cancel button has the red treatment in both themes; cancellation dismisses the relevant dialog without starting an export; non-Cancel actions remain distinguishable and functional.
