# Implementation Plan: User Documentation

**Branch**: `SpecKit` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Update the extension's existing English README to document the released user workflow and version 1.3.0 behavior, including record-type editing, paging, export choices, CSV limitations, and the four requested screenshot categories. This is a documentation-only change: retain the README as the user guide, reference screenshots already stored in `media/`, and do not change runtime behavior or add dependencies.

## Technical Context

**Language/Version**: Markdown for the deliverable; the existing extension is JavaScript and declares VS Code `^1.85.0` support.

**Primary Dependencies**: No new dependencies. The extension's existing VS Code API integration and `exceljs` dependency are documented only as needed to describe user-visible behavior.

**Storage**: `README.md` and screenshot assets under `media/`, tracked in the repository.

**Testing**: `npm test` runs the existing Node.js test suite. Documentation validation also requires checking README claims against the released behavior and confirming all repository-relative screenshot links resolve.

**Target Platform**: README rendered in GitHub; extension users on VS Code 1.85 or newer on supported desktop platforms.

**Project Type**: VS Code extension; this feature changes end-user documentation only.

**Performance Goals**: Not applicable to static documentation.

**Constraints**: Keep the guide in English and focused on end-user use; describe released behavior accurately; retain raw, unquoted CSV semantics and delimiter/line-break warnings; use repository-relative links for the four screenshot categories; do not add development or publishing instructions.

**Scale/Scope**: One end-user guide and its existing screenshot assets. No runtime, package, or test-code changes are in scope.

## Constitution Check

The project constitution is still the unratified SpecKit template and contains placeholders rather than project principles. No authoritative constitution gates can be evaluated. The feature remains documentation-only, introduces no dependencies, and is bounded by the user-facing requirements in the spec.

**Pre-design gate**: PASS — no ratified principles or explicit governance gates are available; no design choice conflicts with the feature spec.

## Project Structure

### Documentation (this feature)

```text
specs/009-user-documentation/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── user-workflow.md
└── tasks.md             # Created later by /speckit-tasks
```

### Source Code (repository root)

```text
README.md                # End-user guide being specified
media/
├── record-type-custom-field-names.png
├── export-format-dialog.png
├── csv-custom-delimiter.png
├── flat-export-header.png
└── structured-export-header.png
src/                     # Existing extension implementation; unchanged
test/                    # Existing Node.js tests; unchanged
package.json             # Existing scripts and extension metadata; unchanged
```

**Structure Decision**: Keep the user guide at the repository root and use existing `media/` assets. Spec artifacts are isolated in the feature directory. No source, test, or package files need modification for this documentation feature.

## Phase 0: Research

See [research.md](./research.md). The spec and current repository context resolve all design choices; no research agents are needed.

## Phase 1: Design

- [Data model](./data-model.md) defines the documentation entities, content relationships, and validation rules.
- [User workflow contract](./contracts/user-workflow.md) records the existing extension behavior the guide must describe.
- [Quickstart](./quickstart.md) provides runnable and manual checks for validating the guide and its screenshots.

**Post-design gate**: PASS — the design adds no runtime interfaces or dependencies and is consistent with the requirements. The constitution remains an unratified template, so no additional governance gates can be checked.

## Complexity Tracking

No constitution violations or additional architectural complexity.
