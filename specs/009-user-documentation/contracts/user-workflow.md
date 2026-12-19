# User Workflow Contract

This contract captures the existing user-facing behavior that the README must describe. It does not define a new runtime interface.

## Open and Load a File

- The user opens the viewer with **LabVIEW Datalog Viewer: Open Datalog File** from the VS Code Command Palette.
- **Load datalog file** opens a picker for a local `.dat` file.
- The viewer may suggest a record type from embedded metadata; a saved sidecar definition takes precedence. The user can define the type manually when metadata is missing or unsupported.
- Selecting a replacement file loads its saved type definition or metadata suggestion. Cancelling the picker leaves the current file open.

## Define a Record Type

- A record is described by a top-level Cluster whose fields must match the file's order and types.
- The user can edit field names and types, add or remove fields, create nested cluster fields, choose array element types, and provide enum storage and labels.
- **Save record type** stores a reusable definition beside the data file as `<filename>.dat.type.json`.
- Custom field names affect displayed and exported headers, not the source Datalog file.

## Browse Records

- The default page size is 50 records; the user can choose 1–10,000.
- **Load page**, **Previous**, and **Next** browse indexed ranges rather than loading the full file.
- A page is capped at 8 MiB and may contain fewer records than requested. A record larger than the cap is reported as an error.

## Export Records

- **Export page** writes the displayed page; **Export file** writes all records.
- Both actions offer **Flat (CSV)**, **Flat (XLSX)**, and **Structured (XLSX)**.
- Flat XLSX uses one header row with dotted cluster paths. Structured XLSX uses multiple cluster header rows; empty clusters are omitted.
- CSV asks for a delimiter, including a custom single character. Fields are written raw without quoting or escaping, so delimiter or line-break characters in field names or values can misalign the output.
- Arrays are joined with commas inside a field; enum values include a label and raw numeric value when a label is available. The record number is included in the first column.

## Data Types and Limits

- The guide may document clusters, Booleans, strings, signed and unsigned 8/16/32/64-bit integers, SGL, DBL, EXT, enums, and supported one-dimensional arrays.
- Complex values, fixed-point values, multidimensional arrays, and non-local files are not currently supported.
- I64/U64 values are displayed as decimal strings to preserve precision. EXT values are supported as IEEE binary128 (16 bytes).
