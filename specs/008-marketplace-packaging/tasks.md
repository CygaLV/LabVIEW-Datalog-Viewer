---
description: "Implementation tasks for Marketplace Identity and Packaging"
---

# Tasks: Marketplace Identity and Packaging

**Input**: Design documents in `specs/008-marketplace-packaging/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, and `quickstart.md`

**Tests**: Focused Node.js tests are included as specified by the implementation plan and packaging contract.

## Phase 1: Setup

**Purpose**: No project initialization is needed. The repository already has Node.js, npm scripts, `@vscode/vsce`, and the existing test runner.

## Phase 2: Foundational

**Purpose**: No new shared infrastructure is required. Existing package scripts and repository layout support the user stories.

---

## Phase 3: User Story 1 - Identify the extension in the Marketplace (Priority: P1)

**Goal**: Ensure the Marketplace-facing manifest identity and user assets identify the extension consistently.

**Independent Test**: Inspect `package.json` and verify the required name, publisher, description, repository, and icon metadata; confirm `README.md` and `media/icon.png` remain eligible for inclusion under `.vscodeignore`.

### Implementation for User Story 1

- [X] T001 [P] [US1] Verify and correct Marketplace identity in `package.json` and asset inclusion in `.vscodeignore`; ensure `README.md` and `media/icon.png` exist. Follow `data-model.md` definitions for `Extension Identity.name`, `Extension Identity.displayName`, `Extension Identity.publisher`, `Extension Identity.description`, `Extension Identity.repository.url`, `Extension Identity.icon`, and `Extension Identity.documentation`.

**Checkpoint**: The manifest and source assets independently satisfy the Marketplace identity requirements.

---

## Phase 4: User Story 2 - Build a versioned extension package (Priority: P1)

**Goal**: Create a VSIX with matching manifest and lockfile versions, run prepublish tests, and stop safely on invalid metadata, declined reconciliation, or packaging failure.

**Independent Test**: Run `npm test` and `npm run package:vsix`; inspect the generated archive and verify its filename, embedded manifest, version fields, README, and icon. Use isolated fixtures to verify accepted and declined version reconciliation and test-failure behavior.

### Tests for User Story 2

- [X] T002 [P] [US2] Add focused Node.js tests in `test/package-vsix.test.js` using isolated fixtures for valid and invalid versions, both reconciliation directions, accepted and declined prompts, identity and asset validation, prepublish failure, and VSIX contents. Use `data-model.md` as the canonical definition for `Release Version.manifestVersion`, `Release Version.lockfileVersion`, `Release Version.rootPackageVersion`, `Release Version.comparison`, and `Release Version.consent`.

### Implementation for User Story 2

- [X] T003 [US2] Implement preflight validation, SemVer comparison, confirmation, and version reconciliation in `scripts/package-vsix.js`; update only the lower version field(s), reread version data before naming the artifact, and ensure refusal or invalid metadata exits before VSIX creation. Declare a direct SemVer dependency in `package.json` and update `package-lock.json` if needed. Follow `data-model.md` definitions for `Release Version.manifestVersion`, `Release Version.lockfileVersion`, `Release Version.rootPackageVersion`, `Release Version.comparison`, and `Release Version.consent`.
- [X] T004 [US2] Complete VSIX orchestration and failure handling in `scripts/package-vsix.js` so the existing `vscode:prepublish` test hook runs before artifact creation, the package is written under `builds/` with the reconciled identity and version, and successful output is reported only after verifying the manifest, README, and icon in the archive. Follow `data-model.md` definitions for `VSIX Artifact.fileName`, `VSIX Artifact.path`, `VSIX Artifact.manifest`, `VSIX Artifact.contents`, and `VSIX Artifact.testStatus`.

**Checkpoint**: The package command produces a verified VSIX only when metadata and versions agree and prepublish tests pass.

---

## Phase 5: Polish & Cross-Cutting Validation

**Purpose**: Validate the complete workflow against the documented quickstart.

- [X] T005 Run `npm test` and `npm run package:vsix`, then inspect the resulting VSIX against `specs/008-marketplace-packaging/quickstart.md`; verify matching package and lockfile versions and all required archive contents.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No tasks; the existing project setup is sufficient.
- **Foundational (Phase 2)**: No tasks; no shared infrastructure blocks implementation.
- **User Stories (Phase 3+)**: Both stories can start independently after reviewing the existing project structure.
- **Polish (Phase 5)**: Depends on completion of User Story 2.

### User Story Dependencies

- **User Story 1 (P1)**: No dependencies; can be implemented and checked independently.
- **User Story 2 (P1)**: No dependency on User Story 1; package workflow tests use isolated fixtures.

### Within User Story 2

- T002 adds focused tests before implementation.
- T003 implements preflight and reconciliation after T002.
- T004 completes package creation and artifact verification after T003.
- T005 runs final quickstart validation after the story is complete.

### Parallel Opportunities

- T001 and T002 can run in parallel because they work on separate files and the workflow tests use isolated fixtures.
- User Story 1 and User Story 2 can be developed independently; within User Story 2, T003 and T004 must remain sequential because both change `scripts/package-vsix.js`.

## Parallel Example: User Story 1 and User Story 2

```text
Task: T001 Verify Marketplace identity and asset inclusion in package.json and .vscodeignore
Task: T002 Add isolated packaging workflow tests in test/package-vsix.test.js
```

## Implementation Strategy

### MVP First

1. Complete T001 to ensure the extension identity and assets are correct.
2. Validate User Story 1 independently by inspecting the manifest and package inclusion rules.
3. Implement T002–T004 to enable safe versioned packaging.

### Incremental Delivery

1. Deliver the identity and asset requirements in User Story 1.
2. Add version reconciliation and packaging in User Story 2.
3. Run T005 and confirm the complete workflow against `quickstart.md`.

---

## Phase 6: Convergence

- [ ] T006 CRITICAL: Establish the repository's Node.js LTS baseline in `package.json` and `.nvmrc`, verify it against the official Node.js LTS schedule, and add a validation step; obtain developer approval before any migration to a newer version per Constitution III and IV (missing).
- [X] T007 CRITICAL: Review direct and transitive dependencies in `package-lock.json` and record their license identifiers and compatibility with the project MIT license in `THIRD_PARTY_LICENSES.md`; resolve missing or incompatible licenses before distribution per Constitution V (partial).
- [X] T008 HIGH: Re-evaluate the constitution gate in `specs/008-marketplace-packaging/plan.md` against the ratified principles and record the LTS, licensing, documentation, and UI compliance outcomes per plan: Constitution Check (contradicts).
