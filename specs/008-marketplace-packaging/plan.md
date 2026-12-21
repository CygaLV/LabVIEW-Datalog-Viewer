# Implementation Plan: Marketplace Identity and Packaging

**Branch**: `008-marketplace-packaging` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Prepare a version-consistent, identity-correct VSIX package for the VS Code Marketplace. Keep the existing `@vscode/vsce` packaging flow and `builds/` output. Validate required manifest metadata and packaged assets; if manifest and lockfile versions differ, ask before aligning the lower version to the higher version. Run the existing `vscode:prepublish` test hook before creating the artifact.

## Technical Context

**Language/Version**: JavaScript (CommonJS) on Node.js.

**Primary Dependencies**: `@vscode/vsce` `^3.9.2` for VSIX creation; npm for project scripts, lockfile, and the test runner.

**Storage**: Local project files only: `package.json`, root fields in `package-lock.json`, user-facing `README.md`, `media/icon.png`, and the generated `builds/` artifact.

**Testing**: `npm test`, invoked by the existing `vscode:prepublish` lifecycle script before VSIX creation; focused Node.js tests for version checks, reconciliation, refusal, and failure behavior.

**Target Platform**: Local Node.js packaging environment for a VS Code extension distributed as a VSIX.

**Project Type**: Single-project VS Code extension.

**Performance Goals**: No build-time target is specified; packaging creates one local artifact per invocation.

**Constraints**: Preserve the specified Marketplace identity; keep manifest and both lockfile root version fields synchronized; require user confirmation before version reconciliation; a decline or failing test must not produce a new VSIX; Marketplace publication and credentials are out of scope.

**Scale/Scope**: One extension manifest, one npm lockfile, one documentation entry point and icon, and one versioned VSIX artifact per successful packaging run.

## Constitution Check

The constitution was ratified after this plan was drafted; the earlier placeholder-based
PASS is superseded by this review.

- **Documentation and UI language**: PASS — the feature documents, Marketplace description,
  command title, and extension UI text inspected are in English.
- **Dependency licensing**: PASS — all 401 locked dependencies have a recorded license
  review in [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md). Runtime dependencies
  are compatible with the project license; the restricted VSCE-SIGN terms apply only to
  development tooling, which is not included in the VSIX.
- **Node.js LTS baseline**: BLOCKED — packaging was validated with Node.js `24.24.0`,
  while the official [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
  currently lists `26.15.1` as the newest LTS patch. The project declares no `engines.node`
  or runtime pin. Developer approval is required before migrating to that newer LTS line;
  see T006 in `tasks.md`.

**Current gate**: BLOCKED pending developer approval for the Node.js LTS baseline migration.

## Project Structure

### Documentation (this feature)

```text
specs/008-marketplace-packaging/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── marketplace-package.md
└── tasks.md
```

### Source Code (repository root)

```text
package.json                 # Extension identity, release version, package scripts
package-lock.json            # Reproducible dependencies and root release version
README.md                    # Marketplace-facing user documentation
media/
└── icon.png                 # Marketplace icon
scripts/
└── package-vsix.js          # Version preflight, confirmation, and VSIX orchestration
test/
└── package-vsix.test.js     # Package validation and version-reconciliation tests
builds/
└── labview-datalog-viewer-<version>.vsix
.vscodeignore                # VSIX inclusion and exclusion rules
```

**Structure Decision**: Keep packaging in the existing `scripts/package-vsix.js` entry point and preserve the existing manifest, README, icon, tests, and `.vscodeignore` layout. Add focused packaging tests under the existing Node.js test runner. Do not add a separate publishing service or change Marketplace credentials.

## Design Decisions

- Treat the extension manifest as the identity source; validate the required product, publisher, description, repository, icon, and documentation values before packaging.
- Compare manifest and npm lockfile root versions using semantic-version precedence. If they differ, show the user the current values and the proposed higher version before modifying any version field.
- On acceptance, update only the lower version value(s), including both root lockfile version locations when the lockfile is lower; reread the files before deriving the artifact name. On refusal, stop before VSIX creation.
- Preserve `builds/<name>-<version>.vsix` and use the reconciled manifest version.
- Keep `npm test` in `vscode:prepublish`; `@vscode/vsce` runs that hook before creating the VSIX, so a failed test run aborts packaging.
- Verify the final artifact includes its manifest, `README.md`, and `media/icon.png`.

## Constitution Check (Post-Design)

**Post-design gate**: BLOCKED pending approval of the Node.js LTS baseline migration.
The license review and English-language checks pass. The existing VSIX version mismatch
flow requests confirmation before changing release versions, as required by FR-009.
No runtime or dependency migration has been performed without approval.

## Complexity Tracking

No constitutional violations or additional architectural complexity require justification.
