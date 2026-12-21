<!--
Sync Impact Report
Version change: unratified template -> 1.0.0 (initial ratification)
Modified principles:
- Principle 1 placeholder -> I. English Documentation
- Principle 2 placeholder -> II. English User Interface
- Principle 3 placeholder -> III. Latest Supported LTS
- Principle 4 placeholder -> IV. Approved Version Migrations
- Principle 5 placeholder -> V. Open-Source Licensing
Added sections: Applicability and Exceptions; Development Workflow and Quality Gates
Removed sections: none
Follow-up TODOs: none
-->

# LabVIEW Datalog Viewer Constitution

## Core Principles

### I. English Documentation

All project-authored documentation MUST be written in English. This includes Markdown
specifications, plans, task lists, READMEs, user guides, and release notes.

### II. English User Interface

All extension-rendered user interface text MUST be in English, including command titles,
labels, notifications, prompts, and error messages. This rule does not require user data
or file contents to be in English.

### III. Latest Supported LTS

Every runtime, platform, framework, or build tool that offers a vendor-supported LTS
release MUST use the newest supported LTS line and its latest patch. If no LTS release
exists, use a stable, supported release and record that no LTS channel is available. If
an existing component requires migration to meet this rule, record the gap and obtain
approval before changing its version.

### IV. Approved Version Migrations

Any migration or upgrade to a newer component or library version MUST receive prior
developer approval. This includes changes to dependency manifests and lockfiles, including
patch and security updates. Record the approval in the relevant issue or pull request
before making the version change. Do not perform automatic version migrations.

### V. Open-Source Licensing

Every third-party library used or distributed by the project, including transitive
dependencies, MUST be free to use and have a license that permits its use and
redistribution in this open-source solution. Before adoption or upgrade, review and
record the applicable license and its compatibility with the project's license. Do not
add a library when its license is missing, unclear, or incompatible until the concern is
resolved and the developer approves its use.

## Applicability and Exceptions

These principles apply to the VS Code extension, its runtime and build tooling, shipped
dependencies, and project documentation. The English documentation, English UI, and
open-source licensing principles have no exceptions. A temporary exception to the LTS
principle requires prior developer approval and a written rationale, scope, and review
date in an issue or pull request. An exception does not authorize an unapproved version
migration.

## Development Workflow and Quality Gates

Before selecting or adding a component, document its supported release lines, LTS status,
proposed version, license, and compatibility with the project. Before approving a change,
reviewers MUST verify that documentation and UI text are in English, used components
meet the LTS policy or have a recorded exception, version migrations have recorded
approval, and introduced or updated dependencies meet the licensing principles. The
release review MUST confirm that any approved exception remains valid.

## Governance

This constitution governs project work and MUST be checked during feature planning and
change review. Amendments require developer approval and an updated Sync Impact Report.
The constitution version follows semantic versioning: MAJOR for backward-incompatible
governance changes or removed principles; MINOR for new principles or materially expanded
rules; PATCH for clarifications and wording changes that do not alter policy. Every
amendment MUST update the version and last-amended date. Reviewers MUST block changes
that violate this constitution or lack required approval.

**Version**: 1.0.0 | **Ratified**: 2026-12-21 | **Last Amended**: 2026-12-21
