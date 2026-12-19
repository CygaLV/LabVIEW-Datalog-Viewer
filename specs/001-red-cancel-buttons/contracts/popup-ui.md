# Popup UI Contract

## Scope

Applies to extension-created popup dialogs with a Cancel action, including the export-format and CSV-delimiter dialogs. Editor- and operating-system-owned dialogs are excluded.

## Cancel action

- Every Cancel button uses the shared Cancel-specific visual treatment.
- The button itself is red, not only its label or icon.
- Its label remains readable in light and dark editor themes; hover must not make it appear non-red, and keyboard focus remains visible.
- Non-Cancel actions retain their existing distinguishable appearance.
- Clicking Cancel closes the current popup and does not continue its operation.
- Pressing the dialog's standard keyboard cancellation action (Escape) closes it without continuing the operation.
- The format choices, CSV confirmation action, and their existing behavior remain unchanged.

## Current coverage

| Popup | Cancel action | Cancel result |
|---|---|---|
| Export-format dialog | Cancel | Close and clear the pending export selection |
| CSV-delimiter dialog | Cancel | Close and clear the pending export selection; do not start CSV export |
