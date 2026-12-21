# Quickstart: Marketplace Identity and Packaging

## Prerequisites

- Node.js and npm installed.
- Project dependencies installed with `npm ci`.
- The project checkout contains `package.json`, `package-lock.json`, `README.md`, and `media/icon.png`.

## Validate Metadata and Versions

Inspect `package.json` and confirm the Marketplace identity matches the requirements in [spec.md](./spec.md). Compare `package.json.version`, `package-lock.json.version`, and `package-lock.json.packages[""].version`.

## Automated Validation and Packaging

Run the test suite:

```sh
npm test
```

Build the VSIX:

```sh
npm run package:vsix
```

Expected result: the packaging command runs the configured `vscode:prepublish` test hook and creates `builds/labview-datalog-viewer-<version>.vsix` only after the tests pass.

Inspect the VSIX archive and verify that it contains the extension manifest, `README.md`, and `media/icon.png`. Confirm the embedded manifest version and artifact filename match both lockfile root version fields.

## Version Mismatch Acceptance Checks

Use temporary test fixtures or automated tests so the working release files are not changed during validation:

1. Make a fixture where a lockfile root version is lower than the manifest version. Run the package command and accept reconciliation. Verify both lockfile root version fields match the manifest and the resulting VSIX filename.
2. Make a fixture where the manifest version is lower than the lockfile version. Accept reconciliation and verify the manifest and lockfile agree at the higher version before packaging.
3. Repeat with a mismatch and decline. Verify the command exits unsuccessfully and creates no new VSIX.
4. Simulate a failing `vscode:prepublish` test in an isolated fixture. Verify that packaging fails and no new VSIX is created.

For version fields and lifecycle details, see the [data model](./data-model.md). For exact command behavior and output guarantees, see the [package contract](./contracts/marketplace-package.md).
