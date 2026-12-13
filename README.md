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

## Development

1. Open this folder in VS Code.
2. Run `npm install`.
3. Press `F5` to start an Extension Development Host.
4. Run `npm test` for the focused decoder tests.
5. Use Node.js 22 or newer and run `npm run package:vsix` to create a VSIX package.

Before publishing, replace the provisional `publisher` value in `package.json` with the ID of your Marketplace publisher.

## Publishing

1. Create a publisher at <https://marketplace.visualstudio.com/manage>.
2. Replace `your-publisher-id` in `package.json` with that publisher ID.
3. Create an Azure DevOps personal access token with Marketplace (Manage) scope.
4. Run `npx vsce login <publisher-id>` and enter the token when prompted. Do not commit or share the token.
5. Run `npm run publish:marketplace`.

Adding a public repository URL to the `repository` field in `package.json` is recommended. The package can be built without it, but `vsce` will show a warning.
