# Research: User Documentation

## Decision 1: Keep the README as the primary user guide

- **Decision**: Update the existing repository-root `README.md`; do not introduce a separate documentation site or framework.
- **Rationale**: The feature spec identifies the README as the primary guide and asks for a direct, version 1.3.0 user workflow.
- **Alternatives considered**: A separate website or generated documentation system. Both add maintenance and build scope without improving the requested README experience.

## Decision 2: Reuse the repository's screenshot assets

- **Decision**: Link to the existing screenshots in `media/` using repository-relative paths and contextual captions.
- **Rationale**: The required images already exist in the repository, and relative links render both in the repository and in the README preview.
- **Alternatives considered**: Hosting images externally or duplicating them in the spec directory. External hosting adds availability and ownership dependencies; duplicates create unnecessary maintenance.

## Decision 3: Validate claims against released behavior without changing implementation

- **Decision**: Treat the current extension behavior and the feature spec as the source for user-facing instructions; use the existing test suite plus link and visual checks for validation.
- **Rationale**: The spec explicitly limits this feature to documenting released behavior and excludes runtime changes.
- **Alternatives considered**: Adding a documentation framework, new test tooling, or runtime changes to support the guide. None is needed to satisfy the requirements.

## Unknowns and Research Dispatch

No `NEEDS CLARIFICATION` items or unselected technologies remain in the technical context. The feature introduces no new external service or dependency, so there are no research-agent tasks to dispatch.
