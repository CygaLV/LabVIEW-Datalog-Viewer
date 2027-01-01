# Search Validation Quickstart

## Prerequisites

- Node.js 24 LTS and npm, as used for project development.
- Dependencies installed from the repository lockfile (`npm ci`).
- VS Code capable of running the extension.
- A local `.dat` file the viewer can load, with a record type containing numeric, string, Boolean or enum, and array fields for the corresponding checks.

## Automated validation

From the repository root:

```sh
npm test
```

Expected: all existing and search-focused Node.js tests pass, including typed comparisons, exact integer ordering, regex validation, range endpoint behavior, array matching, AND-before-OR evaluation, source order, and cancellation/error handling.

## Manual end-to-end scenarios

1. Launch the extension, load a supported local Datalog file, and confirm the main viewer exposes **Search** beside **Load page**.
2. Select **Search**. Confirm that a distinct Search tab opens. Select Search again in the main viewer and confirm the existing Search tab is focused.
3. Add a numeric Equal filter and run it. Confirm the results contain the expected rows with their original one-based record positions.
4. Add a case-sensitive string regular-expression filter, then test a malformed expression. Confirm valid matches appear and an invalid expression is identified without starting a scan.
5. Test numeric Greater than, Lower than, Between with both endpoint settings, and decimal-string integer comparisons using values larger than JavaScript's exact integer range.
6. Test Boolean and enum exact equality, a nested cluster leaf selected by flat path, and an array filter that matches when any element satisfies the comparison.
7. Create a three-filter expression mixing AND and OR. Confirm AND binds before OR and compare the results with the expected source records.
8. Use a file large enough for progress to appear. Cancel the scan and confirm it reports cancellation, stops requesting further batches, and does not leave partial results displayed as completed.
9. Run a query with no matches and confirm a clear empty state. Trigger a read/decode error and confirm an explicit error with no stale results.
10. With a Search tab open, load another Datalog file in its owner viewer and confirm the Search tab closes. Repeat, then close the owner viewer and confirm the Search tab closes.

## Validation record

- **Automated tests**: Passed (`npm test`, 48 tests) on 2027-01-01.
- **Manual end-to-end scenarios**: All 10 scenarios passed, as reported by the user on 2027-01-01.

## Related design

- [Data model](./data-model.md) defines filter and result semantics.
- [Search workflow contract](./contracts/search-workflow.md) defines the UI, message, cancellation, and lifecycle expectations.
