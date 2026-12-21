# Data Model: Marketplace Identity and Packaging

## Extension Identity

The public identity stored in the extension manifest and presented in the VSIX.

| Field | Type | Constraints and source |
|---|---|---|
| `name` | String | `labview-datalog-viewer`; forms the base of the VSIX filename. [FR-005](./spec.md#functional-requirements) |
| `displayName` | String | `LabVIEW Datalog Viewer`. [FR-001](./spec.md#functional-requirements) |
| `publisher` | String | `Cyga`. [FR-002](./spec.md#functional-requirements) |
| `description` | String | Identifies the extension as community-built and disclaims NI affiliation and endorsement. [FR-003](./spec.md#functional-requirements) |
| `repository.url` | URL | Points to `CygaLV/LabVIEW-Datalog-Viewer`. [FR-004](./spec.md#functional-requirements) |
| `icon` | Repository-relative path | Identifies the extension icon, `media/icon.png`, which must be present in the VSIX. [FR-007](./spec.md#functional-requirements) |
| `documentation` | Packaged file set | Includes user-facing `README.md`. [FR-007](./spec.md#functional-requirements) |

## Release Version

The semantic version identifying one release across the package manifest, npm lockfile, and VSIX.

| Field | Type | Constraints and source |
|---|---|---|
| `manifestVersion` | SemVer string | Read from `package.json.version`. |
| `lockfileVersion` | SemVer string | Read from `package-lock.json.version`; it must match the release version. [FR-006](./spec.md#functional-requirements) |
| `rootPackageVersion` | SemVer string | Read from `package-lock.json.packages[""].version`; it must match the release version. |
| `comparison` | SemVer ordering | If versions differ, determine the higher and lower versions before asking for confirmation. [FR-009](./spec.md#functional-requirements) |
| `consent` | `accepted \| declined` | Required to reconcile a mismatch. Declining aborts packaging without a VSIX. [FR-009](./spec.md#functional-requirements) |

When reconciliation is accepted, update the lower version value to the higher one. If the lockfile is lower, update both its top-level `version` and its root package entry. If the manifest is lower, update `package.json.version`. Do not change dependency versions as part of reconciliation.

## VSIX Artifact

| Field | Type | Constraints and source |
|---|---|---|
| `fileName` | String | `<name>-<version>.vsix`, using the reconciled manifest name and version. [FR-005](./spec.md#functional-requirements), [SC-003](./spec.md#success-criteria) |
| `path` | Local filesystem path | Written under `builds/` by the project packaging command. |
| `manifest` | Embedded extension manifest | Carries the agreed identity and release version. [SC-001](./spec.md#success-criteria), [SC-003](./spec.md#success-criteria) |
| `contents` | Packaged files | Includes the identifying icon and user-facing documentation. [FR-007](./spec.md#functional-requirements) |
| `testStatus` | `passed \| failed` | A successful package is only produced after the configured test suite passes. [FR-008](./spec.md#functional-requirements) |

## Packaging Lifecycle

`preflight` → `version-check` → optionally `reconciliation-confirmation` → optionally `reconcile-versions` → `prepublish-tests` → `create-vsix` → `verify-artifact`.

- A mismatch prompt reports both current versions and the proposed higher version.
- Acceptance updates the lower version field(s), then rereads the manifest before choosing the VSIX filename.
- Declining stops before test or VSIX creation and leaves no new package artifact.
- A failing prepublish test prevents VSIX creation and is reported as a packaging failure.
