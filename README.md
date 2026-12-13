# LabVIEW Datalog Viewer

A community-built VS Code extension for viewing National Instruments LabVIEW Datalog (`.dat`) files. Not affiliated with or endorsed by NI.

## Features

- Choose a local LabVIEW Datalog file from the Command Palette.
- Define the record cluster in a visual tree editor.
- Choose the number of records to inspect per page (50 by default, up to 10,000).
- Read indexed record ranges instead of loading the entire file.
- Save and reuse the type definition beside the Datalog file.

Supported values are clusters, UTF-8 strings (with Windows-1252 fallback for legacy strings), signed and unsigned 8/16/32/64-bit integers, SGL, DBL, EXT, enums, and one-dimensional arrays of these scalar types. I64/U64 values are shown as decimal strings to preserve precision. Enum labels are editable in the type editor.

EXT storage format must be selected per field: IEEE binary128, x87 80-bit, or x87 80-bit padded to 12/16 bytes. The provided Windows-generated EXT sample confirms 16-byte IEEE binary128 for that file. The x87 variants have synthetic unit tests but are not yet confirmed against a LabVIEW-generated file. Complex and fixed-point values are not supported yet.

Pages are capped at 8 MiB. A page may contain fewer records than requested if it reaches this limit; a record larger than the limit is reported as an error rather than loaded into memory.

## Usage

1. Install **LabVIEW Datalog Viewer** from the VS Code Marketplace.
2. Run **LabVIEW Datalog Viewer: Open Datalog File** from the Command Palette.
3. Select a `.dat` file.
4. Define the record cluster and select **Load page**.
5. Use **Previous** and **Next** to browse the records.

The type definition is saved beside the source file as `<filename>.dat.type.json`.
