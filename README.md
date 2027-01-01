# LabVIEW Datalog Viewer

A community-built VS Code extension for viewing National Instruments LabVIEW Datalog (`.dat`) files. Not affiliated with or endorsed by NI.

## Features

- Choose a local LabVIEW Datalog file from the Command Palette.
- Start from the record structure and field names detected in the file metadata, then edit them in the visual tree editor.
- Choose the number of records to inspect per page (50 by default, up to 10,000).
- Read indexed record ranges instead of loading the entire file.
- Search the entire loaded file with typed filters, progress updates, and cancellation.
- Save and reuse the type definition beside the Datalog file.
- Export the current page or the entire Datalog file to an Excel workbook (`.xlsx`).

Supported values are clusters, Booleans, UTF-8 strings (with Windows-1252 fallback for legacy strings), signed and unsigned 8/16/32/64-bit integers, SGL, DBL, EXT, enums, and one-dimensional arrays of these scalar types. I64/U64 values are shown as decimal strings to preserve precision. Enum labels are editable in the type editor.

EXT values are supported as IEEE binary128 (16 bytes), as confirmed by the provided Windows-generated sample. Complex and fixed-point values are not supported yet.

Pages are capped at 8 MiB. A page may contain fewer records than requested if it reaches this limit; a record larger than the limit is reported as an error rather than loaded into memory.

## Usage

### Open a Datalog file

1. Install **LabVIEW Datalog Viewer** from the VS Code Marketplace.
2. Open the Command Palette (`Ctrl+Shift+P` on Windows/Linux or `Cmd+Shift+P` on macOS).
3. Run **LabVIEW Datalog Viewer: Open Datalog File** to open the viewer.
4. Select **Load datalog file** in the viewer and choose a local `.dat` file. Its name and the number of records are shown above the record type editor.

To switch files, select **Load datalog file** again and choose another file. The viewer replaces the current file and loads the new file's saved type definition or metadata suggestion. Cancelling the file picker leaves the current file open.

The extension reads the type descriptor embedded in the file, when it can, and uses it to suggest field names and structure. Review the suggestion before loading data. If a type definition has already been saved for this file, that saved definition is used instead. If the metadata is missing or unsupported, define the record type manually.

### Define or edit the record type

Each Datalog record is described as a top-level **Cluster**. The fields must match the values in the file in both order and type; an incorrect definition can cause records to be misread.

- Edit a field name directly in its text box.
- Select a field's type from its type menu.
- Use **Add field** to add a top-level field, or **Add cluster field** to add a field inside a cluster.
- Use **Remove** to delete a field.
- For an **Array**, choose its element type. Only one-dimensional arrays of supported scalar types are supported.
- For an **Enum**, choose its integer storage representation. Optionally enter one label per line; the label order must match the enum values in the file.

You can rename fields from the LabVIEW type descriptor to make them clearer in the viewer. These custom names are used for the displayed columns and exported headers; they do not change the source Datalog file.

![Record type editor with a custom field name](media/record-type-custom-field-names.png)

Supported field types are clusters, Booleans, strings, signed and unsigned 8/16/32/64-bit integers, SGL, DBL, EXT and enums. Boolean values are stored as a byte (`0` or `1`). EXT values are supported as IEEE binary128 (16 bytes). I64/U64 values are displayed as decimal strings to preserve precision.

Select **Load page** to decode records using the current definition. If the decoded values do not look right, check the field order and types, adjust the definition, and load the page again.

Select **Save record type** to reuse the current definition. It is saved next to the Datalog file as `<filename>.dat.type.json` (for example, `measurements.dat.type.json`). The saved definition is used the next time that Datalog file is opened, ahead of any embedded metadata suggestion.

### Browse records

Set **Records per page** to a value from 1 to 10,000, then select **Load page**. Use **Previous** and **Next** to browse the file. The viewer reads indexed record ranges rather than loading the entire file into memory.

Pages are capped at 8 MiB, so a page may contain fewer records than requested. A single record larger than this limit is reported as an error.

### Search records

Select **Search** beside **Load page** to open a separate Search tab for the loaded file. Search scans the entire file in bounded batches; it does not change the currently displayed page. Progress reports the number of records checked and matches found. Select **Cancel search** to stop a scan. The Search tab closes when its owner viewer loads another file or is closed, and selecting **Search** again focuses the existing tab.

Add one or more filters using the displayed leaf fields, including nested cluster paths:

- Numeric fields support **Equal**, **Greater than**, **Less than**, and **Between**. Between lets you include or exclude each endpoint independently. Integer comparisons preserve I64/U64 precision.
- String **Equal** treats the input as a case-sensitive regular expression matched anywhere in the value.
- Boolean and enum fields support exact equality. Enum filters use the raw stored integer value; configured labels are shown for context.
- Array filters use the element type's comparison and match when any element matches. Empty arrays do not match.
- Additional filters can join with **AND** or **OR**. **AND** takes precedence over **OR**.

Matching rows remain in source order and include the original one-based record number. A completed search displays the full result set; canceled or failed searches clear partial results. A record larger than the reader's existing 8 MiB page bound is reported as an explicit read error.

### Export to Excel

Load a page before using **Export page**. This exports only the currently displayed page, using the type definition with which that page was loaded.

Both export actions offer three formats: **Flat (CSV)**, **Flat (XLSX)**, and **Structured (XLSX)**. **Flat (XLSX)** keeps a single header row with dotted cluster paths. **Structured (XLSX)** shows cluster names as a multi-level header. In the structured layout, cluster headings span and merge across their descendant columns; leaf field headings are merged vertically where possible. Empty clusters are omitted.

The format selection dialog also explains the raw CSV behavior:

![Export format dialog with Flat CSV, Flat XLSX, and Structured XLSX options](media/export-format-dialog.png)

The screenshots below show the difference between the two XLSX headers:

**Structured (XLSX)** — cluster headings group their child fields across multiple header rows.

![Structured XLSX export header with merged cluster headings](media/structured-export-header.png)

**Flat (XLSX)** — cluster paths are written as dotted column names in a single header row.

![Flat XLSX export header with dotted cluster paths](media/flat-export-header.png)

When **Flat (CSV)** is selected, choose a delimiter: tabulation, comma, semicolon, or a custom single character. CSV fields are written raw, without quotes or escaping. Ensure the chosen delimiter and line breaks do not occur inside field names or values, or columns and records may no longer line up. Array elements are joined with commas inside a field; if the data contains arrays, avoid using comma as the CSV delimiter.

For a custom delimiter, select **Other** and enter the character to use:

![CSV delimiter dialog with the custom character option](media/csv-custom-delimiter.png)

Select **Export file** to export all records using the current type definition, or **Export page** to export only the currently displayed page.

The extension reads the file in batches and shows progress. Choose a local destination in the save dialog. XLSX exports contain a `Records` worksheet; CSV exports contain the selected flat data as delimited text.

In flat layouts, nested cluster fields use dot-separated column names (for example, `Settings.Enabled`). In all formats, each array is written with its values separated by commas, and enum values include the label and raw numeric value when a label is available. The record number is included in the first column.

Complex and fixed-point values, multidimensional arrays, and non-local files are not currently supported.

## Support the project

[![Buy Me A Coffee](https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png)](https://buymeacoffee.com/cyrilg)

If this project saves you time or is useful to you, consider supporting its development by buying me a coffee ☕. Your contribution helps keep the repository maintained, fix bugs, and add new features.

Thank you so much for your support!