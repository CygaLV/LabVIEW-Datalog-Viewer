# Implementation Plan: Red Cancel Buttons

**Branch**: `SpecKit` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Give every Cancel action in extension-created popups a shared red visual treatment. Apply a reusable CSS class to the existing export-format and CSV-delimiter dialog buttons, use VS Code theme colors for the error-state background and foreground (with readable fallbacks), and preserve the dialogs' existing click and keyboard cancellation behavior.

## Technical Context

**Language/Version**: JavaScript; VS Code extension engine `^1.85.0`

**Primary Dependencies**: VS Code Extension API; browser-native HTML `<dialog>` and Webview CSS; no new dependencies

**Storage**: N/A

**Testing**: `npm test` (`node --test`) plus manual Webview checks for theme contrast, dialog dismissal, and unchanged export actions

**Target Platform**: VS Code Webview on supported desktop platforms; light and dark editor themes

**Project Type**: VS Code extension with a Webview UI

**Performance Goals**: No measurable runtime or rendering overhead

**Constraints**: Keep Cancel visibly red and readable across supported themes; preserve existing click, Escape, and export behavior; do not style editor- or operating-system-owned dialogs

**Scale/Scope**: Two existing extension-created export dialogs; a shared class and style must also cover future extension-created popup Cancel buttons

## Constitution Check

The project constitution is still an unratified template with placeholder principles and governance text. It defines no enforceable project-specific gates. The proposed change is limited to existing Webview markup and CSS, adds no dependencies or data, and preserves existing behavior; no constitution conflict or complexity exception is identified.

## Project Structure

### Documentation (this feature)

```text
specs/001-red-cancel-buttons/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
    └── popup-ui.md
```

### Source Code (repository root)

```text
src/
└── extension.js       # Webview HTML and host-side export handling
media/
├── app.js             # Webview dialog and export interactions
└── styles.css         # Theme-aware Webview button styles
test/
├── csvExport.test.js
└── xlsxExport.test.js
```

**Structure Decision**: Extend the existing single-extension Webview implementation. The markup lives in `src/extension.js`; dialog interactions are in `media/app.js`; shared button presentation belongs in `media/styles.css`. Existing Node tests cover export modules, while popup appearance and cancellation are verified manually.

## Design Review

- Add a reusable Cancel-specific class to both current dialog buttons; future extension-created popup Cancel controls use the same class.
- Use VS Code's theme-provided input-validation error background, foreground, and border colors, with a high-contrast red/white fallback. Keep the red treatment when hovered and retain a visible keyboard-focus indicator.
- Do not alter the click handlers, dialog `cancel` listeners, export-format controls, or CSV confirmation behavior.
- Validate the current light and dark themes manually, and run the existing test suite for regression coverage.

## Post-Design Constitution Check

The design remains confined to markup and CSS, reuses VS Code theme tokens, adds no runtime dependency or persistent state, and leaves export behavior unchanged. No constitution conflict or complexity exception is identified.
