# Marketplace Package Contract

## Command

```sh
npm run package:vsix
```

The command creates a local installable VSIX. It does not publish to the Marketplace or require publisher credentials.

## Preflight

Before creating an artifact, packaging validates the manifest identity and required source assets:

- `name`: `labview-datalog-viewer`
- `displayName`: `LabVIEW Datalog Viewer`
- `publisher`: `Cyga`
- `description`: community-built and not affiliated with or endorsed by NI
- `repository.url`: the `CygaLV/LabVIEW-Datalog-Viewer` repository
- `icon`: `media/icon.png`
- user-facing documentation: `README.md`

## Version Mismatch Interaction

The command compares `package.json.version` with `package-lock.json.version` and `package-lock.json.packages[""].version` using semantic-version ordering.

If any root lockfile version differs from the manifest version, the command displays the current values and offers to align the lower version to the higher version.

- **Accept**: Update only the lower version value(s). If the lockfile is lower, update both lockfile root version fields. Reread the version data and continue only after all root version fields match.
- **Decline**: Stop with a non-zero result. Do not invoke the VSIX creator or produce a new artifact.
- **Invalid version**: Report the invalid version and stop without producing a VSIX.

## Successful Output

- The artifact path is `builds/labview-datalog-viewer-<version>.vsix`.
- The embedded extension manifest and package lockfile report the same release version as the filename.
- The VSIX includes `README.md` and `media/icon.png`.
- The configured `vscode:prepublish` command runs `npm test` before the VSIX is created. A test failure is a packaging failure and produces no new artifact.

## Failure Behavior

The command reports a clear error and exits unsuccessfully when identity validation fails, version reconciliation is declined, a version is invalid, tests fail, or VSIX creation fails. It must not report packaging success in any of these cases.
