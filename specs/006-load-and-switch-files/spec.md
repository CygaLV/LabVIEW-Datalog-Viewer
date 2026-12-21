# Feature Specification: Load and Switch Datalog Files

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests to launch the viewer first, choose a Datalog file through a visible Load datalog file button, and replace a previously loaded file when a new one is selected.

## Clarifications

### Session 2026-12-21

- Q: What should the viewer do if the user tries to load another file while a page is being read? → A: Block loading another file until the current page read finishes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the viewer before choosing a file (Priority: P1)

As a user, I can launch the extension and then choose a Datalog file from its viewer.

**Why this priority**: A visible load action makes the extension's primary workflow clear and allows the viewer to be reused.

**Independent Test**: Run the extension command, verify the viewer opens without a file, and load a local `.dat` file using its Load datalog file button.

**Acceptance Scenarios**:

1. **Given** the extension is not yet displaying a file, **When** the user runs the viewer command, **Then** the viewer opens and offers a Load datalog file action.
2. **Given** the viewer is open, **When** the user selects a local `.dat` file, **Then** the viewer displays the file name, record count, and applicable record type.

### User Story 2 - Replace the loaded file (Priority: P1)

As a user, I can choose a different Datalog file in the same viewer and continue with the new file.

**Why this priority**: Replacing the file avoids requiring users to close and reopen the extension for each file.

**Independent Test**: Load one file, load a second file, and verify that the second file's records and type definition replace the first file's state.

**Acceptance Scenarios**:

1. **Given** a file is already loaded, **When** the user chooses another valid file, **Then** its file name, record count, type, and page state replace the previous file's state.
2. **Given** a file is already loaded, **When** the user cancels the file picker, **Then** the currently loaded file remains available.
3. **Given** a file is already loaded, **When** the selected replacement cannot be opened, **Then** the error is reported and the existing file is not replaced by a failed or partial load.
4. **Given** a page read is in progress, **When** the user tries to load another file, **Then** the viewer prevents a new file selection until the page read finishes.

### Edge Cases

- The user cancels the initial file selection when no file is loaded.
- The user selects a non-local file.
- A new file is selected while a page read or export is still in progress.
- The selected file is valid but has no recognizable type metadata or saved type definition.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The viewer command MUST open the extension's viewer without requiring a file to be selected first.
- **FR-002**: The viewer MUST provide a visible **Load datalog file** action that opens a selector for one local `.dat` file.
- **FR-003**: When a new valid file is selected, the viewer MUST replace the current file and clear state belonging to the previous file, including its displayed page and navigation history.
- **FR-004**: A newly loaded file MUST use its own saved record type when present, otherwise its supported metadata suggestion, otherwise manual type configuration.
- **FR-005**: Cancelling file selection MUST leave the currently loaded file unchanged.
- **FR-006**: A failed file selection or load MUST report an error and MUST NOT replace a successfully loaded file with partial state.
- **FR-007**: The viewer MUST prevent conflicting file replacement while an export is in progress and MUST safely finish active page reads before releasing the previous file.
- **FR-008**: The viewer MUST prevent the user from starting another file selection while a page read is in progress.

### Key Entities *(include if feature involves data)*

- **Viewer session**: The open extension view that can display one selected file at a time.
- **Loaded Datalog file**: The local file currently supplying record data to the viewer.
- **File state**: The selected file's type definition, record count, displayed page, and navigation state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can open the viewer and select a local Datalog file without invoking a separate file-open command.
- **SC-002**: Selecting a second valid file updates all displayed file-specific state to the new file.
- **SC-003**: Cancelling selection preserves the previously loaded file and its displayed data.
- **SC-004**: Failed replacement attempts never present a partially loaded file as the active file.

## Assumptions

- The viewer supports local `.dat` files only.
- The user may replace the loaded file without closing the viewer.
- If replacement is cancelled or fails, retaining the existing valid file is safer than clearing it.
