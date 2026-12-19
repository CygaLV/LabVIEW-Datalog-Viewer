# Feature Specification: LabVIEW Datalog Record Reading

**Feature Branch**: `SpecKit`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User requests to create a VS Code extension for reading LabVIEW Datalog files, support LabVIEW numeric types, handle localized strings, and support Booleans based on the provided sample.

## Clarifications

### Session 2026-12-18

- Q: Which LabVIEW Datalog file-format variants should the reader support? → A: Support layouts confirmed by the current reader and representative fixtures; add another variant only when explicitly required.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read supported Datalog records (Priority: P1)

As a LabVIEW Datalog user, I can view records from a valid local Datalog file using a matching record definition, so that I can inspect the values stored by my LabVIEW application.

**Why this priority**: Reading and accurately decoding records is the extension's core purpose.

**Independent Test**: Open representative Datalog files, provide or accept a matching record definition, and verify that displayed values match the stored records.

**Acceptance Scenarios**:

1. **Given** a valid Datalog file and a matching record definition, **When** records are loaded, **Then** the viewer displays the decoded values in their record order.
2. **Given** a file that is not a supported Datalog file, **When** it is opened, **Then** the viewer reports that it cannot be read as a supported Datalog file.

### User Story 2 - Inspect supported LabVIEW value types (Priority: P1)

As a user, I can read the supported scalar, cluster, enum, and array values without losing their meaning or numeric precision.

**Why this priority**: LabVIEW records use multiple data types, and silently misinterpreted values would make the viewer unreliable.

**Independent Test**: Decode records containing each supported value type, including Booleans and nested clusters, and compare the results with their known values.

**Acceptance Scenarios**:

1. **Given** a record containing supported scalar values and nested clusters, **When** it is decoded, **Then** each value is displayed using the corresponding field type.
2. **Given** a record containing a one-dimensional array of supported scalar values, **When** it is decoded, **Then** the array elements are displayed in their original order.
3. **Given** an enum with configured labels, **When** an enum value is displayed, **Then** its label and raw value are available without losing the raw value.

### User Story 3 - Read localized strings and preserve integer values (Priority: P2)

As a user, I can inspect strings containing accented characters and large 64-bit integers without the viewer corrupting text or rounding values.

**Why this priority**: LabVIEW files may contain localized text and values whose exact integer representation matters.

**Independent Test**: Load fixtures containing UTF-8 and legacy Windows-1252 accented text, plus large signed and unsigned 64-bit values, and compare displayed values with their source values.

**Acceptance Scenarios**:

1. **Given** a valid UTF-8 or legacy Windows-1252 string, **When** its record is displayed, **Then** accented characters remain readable.
2. **Given** an I64 or U64 value, **When** it is displayed, **Then** its exact decimal value is preserved.

### Edge Cases

- A record ends before all values defined by its record type have been read.
- A Boolean byte contains a value other than `0` or `1`.
- A file contains a complex, fixed-point, or otherwise unsupported value type.
- A string contains invalid UTF-8 bytes that can be interpreted using the supported legacy encoding.
- An EXT value uses a representation other than IEEE binary128.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The viewer MUST read valid records using a supported Datalog file layout when given a matching record definition.
- **FR-002**: The viewer MUST support clusters, Booleans, strings, signed and unsigned 8-, 16-, 32-, and 64-bit integers, SGL, DBL, IEEE binary128 EXT values, enums, and one-dimensional arrays of supported scalar values.
- **FR-003**: The viewer MUST interpret Boolean storage values of `0` and `1` as false and true, and MUST report other Boolean byte values as invalid.
- **FR-004**: The viewer MUST display UTF-8 strings and use Windows-1252 as a fallback for legacy strings that are not valid UTF-8.
- **FR-005**: The viewer MUST preserve the exact decimal value of I64 and U64 values.
- **FR-006**: The viewer MUST display enum labels when labels are available and retain access to the raw numeric enum value.
- **FR-007**: The viewer MUST report truncated records and unsupported value types rather than presenting partial or misleading values.
- **FR-008**: EXT values MUST be interpreted as IEEE binary128; other EXT representations, complex values, and fixed-point values are outside the supported scope.
- **FR-009**: The viewer's interface text MUST be in English while preserving accented characters contained in Datalog string values.
- **FR-010**: The viewer MUST claim support only for Datalog file layouts confirmed by the current implementation and representative fixtures; other layouts are unsupported unless explicitly added to scope.

### Key Entities *(include if feature involves data)*

- **Datalog file**: A local file containing indexed LabVIEW records.
- **Record**: An ordered collection of values decoded using a matching record type.
- **Record value**: A supported scalar, enum, cluster, or one-dimensional array value.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every supported value type can be decoded from a valid representative record fixture.
- **SC-002**: All provided representative Datalog samples with matching schemas display their requested records without partial-value errors.
- **SC-003**: UTF-8 and legacy Windows-1252 test strings display their accented characters correctly.
- **SC-004**: Displayed I64 and U64 values match their source decimal values exactly.
- **SC-005**: Invalid Boolean values, truncated records, and unsupported types produce an explicit error rather than a success-shaped partial result.
- **SC-006**: Viewer controls are presented in English, and supported accented string values remain readable.
- **SC-007**: Every Datalog file layout claimed as supported has a representative fixture that the viewer decodes without partial-value errors.

## Assumptions

- A correct record definition is available from the user or from a recognized file type descriptor.
- File access is local; remote and virtual file systems are outside the current supported scope.
- LabVIEW Boolean values in the supported files occupy one byte and use `0` and `1` for false and true.
