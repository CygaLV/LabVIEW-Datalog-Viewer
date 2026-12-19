# Data Model: Red Cancel Buttons

This feature introduces no persistent data, storage, or new application entities. The existing dialogs use transient UI state only.

| UI state | Entry | Cancel transition | Result |
|---|---|---|---|
| Export-format dialog open | User starts a page or file export | Click Cancel or press Escape | Clear the pending export selection, close the dialog, and start no export |
| CSV-delimiter dialog open | User chooses Flat (CSV) | Click Cancel or press Escape | Clear the pending export selection, close the dialog, and start no CSV export |
| Export confirmation | User chooses a format or confirms a delimiter | Not part of this feature | Existing export flow remains unchanged |

The visual treatment is associated with the Cancel action, not with a new data field or persisted preference.
