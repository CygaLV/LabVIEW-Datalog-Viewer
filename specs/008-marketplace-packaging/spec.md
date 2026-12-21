# Feature Specification: Marketplace Identity and Packaging

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests to prepare the extension for the VS Code Marketplace, set its publisher and repository identity, use the LabVIEW Datalog Viewer name consistently, and produce versioned VSIX packages.

## Clarifications

### Session 2026-12-21

- Q: What should packaging do if the version in `package.json` differs from the version in `package-lock.json`? → A: Warn the user and offer to align the lower version to the higher version. If the user accepts, update the lower version and continue packaging; if the user declines, stop without producing a VSIX.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Identify the extension in the Marketplace (Priority: P1)

As a VS Code user, I can identify the extension as an independent viewer for National Instruments LabVIEW Datalog files before installing it.

**Why this priority**: Clear identity helps the intended audience find the extension and prevents confusion about whether it is an NI product.

**Independent Test**: Inspect the extension manifest and Marketplace listing metadata and verify the display name, publisher, description, repository, and icon.

**Acceptance Scenarios**:

1. **Given** a user views the extension listing, **When** they read its name and description, **Then** it is identified as LabVIEW Datalog Viewer and as community-built, not affiliated with or endorsed by NI.
2. **Given** a user views the extension metadata, **When** they inspect its publisher and repository, **Then** the publisher is Cyga and the repository points to the project's GitHub repository.

### User Story 2 - Build a versioned extension package (Priority: P1)

As the extension maintainer, I can build a distributable VSIX whose identity and version agree with the project manifest.

**Why this priority**: A correctly named and versioned artifact is needed to test and distribute a Marketplace release.

**Independent Test**: Build a VSIX and inspect its filename and embedded extension manifest to verify the package name and version agree.

**Acceptance Scenarios**:

1. **Given** a project version is set, **When** its VSIX is packaged, **Then** the artifact is named `labview-datalog-viewer-<version>.vsix` and embeds the same version.
2. **Given** the release package is built, **When** its pre-publication checks run, **Then** the automated test suite completes successfully before packaging is reported as successful.
3. **Given** the manifest and lockfile versions differ, **When** packaging detects the mismatch, **Then** it offers to align the lower version to the higher version; accepting updates the lower version and continues packaging, while declining stops without producing a VSIX.

### Edge Cases

- The package version differs between the manifest and lockfile; packaging asks before aligning the lower version to the higher version and produces no VSIX if declined.
- The VSIX is built from a different version than its filename indicates.
- Marketplace identity or repository metadata is missing or points to a different project.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Marketplace display name MUST be **LabVIEW Datalog Viewer**.
- **FR-002**: The Marketplace publisher identifier MUST be **Cyga**.
- **FR-003**: The extension description MUST identify it as community-built and state that it is not affiliated with or endorsed by NI.
- **FR-004**: Repository metadata MUST reference the LabVIEW Datalog Viewer GitHub repository.
- **FR-005**: The distributable package name MUST use the `labview-datalog-viewer` identity and include its release version.
- **FR-006**: The extension manifest and package lockfile MUST use the same release version.
- **FR-007**: The package MUST include the extension's identifying icon and user-facing documentation.
- **FR-008**: The release packaging process MUST run the project's test suite and MUST NOT report a successful package when the tests fail.
- **FR-009**: If the manifest and lockfile versions differ, packaging MUST warn the user and request confirmation before updating the lower version to the higher version; if declined, packaging MUST stop without producing a VSIX.

### Key Entities *(include if feature involves data)*

- **Extension identity**: The public name, publisher, description, repository, and icon shown to users.
- **Release version**: The version associated with a published extension release.
- **VSIX package**: The distributable extension artifact containing the corresponding release.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Marketplace-facing extension metadata consistently identifies the product as LabVIEW Datalog Viewer under publisher Cyga.
- **SC-002**: The description explicitly disclaims affiliation with or endorsement by NI.
- **SC-003**: For every release build, the VSIX filename, extension manifest, and lockfile report the same version.
- **SC-004**: A VSIX is produced only after the configured test suite passes.
- **SC-005**: When manifest and lockfile versions differ, accepting reconciliation produces a package with matching versions; declining produces no VSIX.

## Assumptions

- Marketplace publication and credential management are performed by the extension maintainer; this specification covers project identity and package preparation, not account administration.
- The GitHub repository remains `CygaLV/LabVIEW-Datalog-Viewer`.
- Version numbers change for releases and are not fixed to one historical version.

