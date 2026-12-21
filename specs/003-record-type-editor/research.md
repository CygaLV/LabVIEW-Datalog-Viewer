# Research: Editable Record Type

## Decision 1: Reuse the reader's existing recursive schema contract

**Decision**: The editor will continue to produce the schema structure validated by `src/datalog.js`: a `Record` root cluster with ordered fields, supported scalar and enum fields, nested clusters, and one-dimensional arrays of supported scalar values.

**Rationale**: The decoder and metadata parser already establish the canonical type vocabulary and reject unsupported or malformed structures. A second schema format or editor-only type system would risk saving definitions that cannot decode records.

**Alternatives considered**:
- Introduce a new editor-specific schema format: rejected because it would require conversion and create divergence from the decoder.
- Allow arbitrary nested arrays or unsupported types in the UI: rejected because the current reader cannot decode them.

## Decision 2: Keep saved types as validated per-file sidecars

**Decision**: Continue saving the validated schema beside the source Datalog file as `<filename>.dat.type.json`. A valid sidecar takes precedence over metadata-derived suggestions; absent sidecars fall back to metadata and then the manual root schema.

**Rationale**: `src/extension.js` already reads and writes this sidecar and validates its JSON through `validateSchema`. This preserves user-edited names and enum labels without modifying the source Datalog file or requiring workspace-wide settings.

**Alternatives considered**:
- Embed the edited type in the Datalog file: rejected because the source file must remain unchanged.
- Store one shared schema in extension-global settings: rejected because record definitions are specific to files and could be applied to the wrong data.

## Decision 3: Invalidate displayed page state on schema edits

**Decision**: Every effective change to a field name, field type, cluster contents, array element type, enum representation, or enum labels clears the displayed rows and page state. The user must explicitly load a page with the updated schema.

**Rationale**: A displayed page is decoded with a particular schema snapshot. Keeping it visible after that schema changes can misrepresent row values or headings. The user selected clearing the page instead of automatic decoding or displaying stale rows.

**Alternatives considered**:
- Automatically re-read the current page on each edit: rejected because it decodes during an unfinished sequence of edits and can surface intermediate errors.
- Keep old rows and mark them stale: rejected by the user's chosen behavior; stale values should not remain visible.

## Decision 4: Guard against late page responses after invalidation

**Decision**: Associate page reads and responses with the active file and schema revision. If the schema changes while a read is in progress, discard that old response; only an explicit load for the current revision may populate the table.

**Rationale**: Clearing the Webview table alone is insufficient if an asynchronous page read started before the edit and completes afterward. The extension host also retains a `currentPage` snapshot for page export, so invalidation must clear the host-side snapshot.

**Alternatives considered**:
- Clear only the DOM and trust in-flight reads to finish before further interaction: rejected because it leaves a race that can show data against the wrong schema.
- Reload automatically when a late response arrives: rejected because the agreed behavior requires an explicit page load after editing.

## Decision 5: Keep Webview layout and error UI within current project patterns

**Decision**: Use the existing Webview section layout, theme-provided colors, live status elements, and table error rendering. Preserve manual validation for visual and interaction requirements and use `npm test` for existing decoder/export regressions.

**Rationale**: The project already provides responsive field-list and table layout, theme variables, accessible labels, and clear error components. Existing Node tests do not instantiate the Webview, so a focused manual scenario is required for the editor and invalidation lifecycle.

**Alternatives considered**:
- Add a Webview automation framework: rejected for this scoped feature because it would introduce setup and dependency overhead; reconsider if UI behavior becomes a frequent regression surface.
