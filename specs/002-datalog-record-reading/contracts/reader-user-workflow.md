# Reader User Workflow Contract

This contract captures the user-facing path for reading a supported local Datalog file in the VS Code extension.

## Open and Read

1. The user runs **LabVIEW Datalog Viewer: Open Datalog File** from the Command Palette.
2. The viewer opens and the user selects **Load datalog file**.
3. The user chooses one local `.dat` file.
4. The reader validates the file header and index. When a matching schema is available from the user or recognized embedded metadata, the user loads a page and sees the decoded values in record and field order.

## Results and Errors

- A valid file and matching schema display complete decoded records.
- Invalid files, unsupported layouts/types, invalid Boolean bytes, and truncated values show an explicit error.
- When embedded metadata is missing or unsupported, the file can remain open so the user can provide a matching record definition.
- Unsupported data must not be shown as a successful partial record.

## Supported Value Presentation

- Booleans display as false/true.
- Strings preserve valid UTF-8 and use Windows-1252 for legacy bytes that are not valid UTF-8.
- I64/U64 values display as exact decimal strings.
- Enum values expose the raw integer and the configured label when available.
- Supported values and binary layout details are defined in [datalog-file-format.md](./datalog-file-format.md).
