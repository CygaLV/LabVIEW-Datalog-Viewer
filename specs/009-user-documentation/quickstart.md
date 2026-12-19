# Quickstart: Validate User Documentation

## Prerequisites

- Node.js and npm for the existing test suite.
- VS Code 1.85 or newer and a supported local LabVIEW Datalog file for the manual workflow check.
- A Markdown preview or GitHub rendering to inspect the README and screenshot links.

## Setup and Automated Validation

From the repository root:

```sh
npm install
npm test
```

**Expected**: The existing Node.js test suite completes successfully. The suite validates extension behavior; it does not replace the README content and screenshot checks below.

## Documentation Validation Scenarios

1. Open `README.md` in a Markdown preview or on GitHub.
   - **Expected**: All four screenshot categories render from repository-relative links: custom field naming, export choices, custom CSV delimiter, and flat versus structured XLSX headers.
2. Follow the documented open-file flow with a local `.dat` file.
   - **Expected**: The viewer opens from the documented Command Palette command and loads the selected file.
3. Follow the type editing and browsing instructions.
   - **Expected**: The reader can identify how to review or edit the record definition, load a page, and navigate records.
4. Follow the page and file export instructions.
   - **Expected**: The three formats are described accurately; CSV's raw, unquoted behavior and delimiter/line-break risks are explicit.
5. Compare data types and limits in the README with the released extension behavior.
   - **Expected**: No unsupported feature is presented as available, and documented limits match the extension.
