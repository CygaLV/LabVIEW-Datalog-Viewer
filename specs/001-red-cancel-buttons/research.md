# Research: Red Cancel Buttons

## Decision 1: Use VS Code theme-aware error colors for Cancel buttons

**Decision**: Style the shared Cancel-button class with the Webview CSS variables for `inputValidation.errorBackground`, `inputValidation.errorForeground`, and `inputValidation.errorBorder`. If a variable is unavailable, use `#b42318` as the background and border fallback and `#fff` as the foreground fallback.

**Rationale**: VS Code documents theme colors as CSS variables available inside Webviews. The paired error background and foreground adapt to the active editor theme and are more appropriate for preserving label contrast than combining a red foreground with the regular button background. The red/white fallback provides a clearly red treatment if a variable is unavailable. The extension already uses VS Code theme variables throughout `media/styles.css`.

**Alternatives considered**:
- A hard-coded red and white pair only: predictably red, but would not adapt to theme customization.
- `errorForeground` alone as the button fill: it is documented as a foreground color, so using it as a background does not provide a matching readable foreground.
- The default primary or secondary button colors: theme-aware, but do not satisfy the explicit red requirement.

**References**:
- [VS Code Theme Color Reference](https://code.visualstudio.com/api/references/theme-color) — documents `inputValidation.errorBackground`, `inputValidation.errorForeground`, and `inputValidation.errorBorder`, and states that theme colors are available as Webview CSS variables.
- [VS Code Webview API Guide](https://code.visualstudio.com/api/extension-guides/webview) — describes Webviews as extension-controlled UI surfaces.

## Decision 2: Reuse the existing dialog behavior and share only the visual rule

**Decision**: Add the reusable class to each existing Cancel button and place its rule in `media/styles.css`. Leave the `click` and `cancel` handlers in `media/app.js` unchanged.

**Rationale**: `src/extension.js` defines both native HTML dialogs and their controls. `media/app.js` already clears pending export state on both button clicks and native dialog cancellation, including Escape. Reusing these paths avoids introducing a second cancellation mechanism and makes future popup buttons opt into the same visual treatment.

**Alternatives considered**:
- Rework the export flow or dialog event handling: unnecessary for a presentation-only change and risks changing cancellation behavior.
- Target the two button IDs individually: covers current dialogs but does not establish a reusable rule for future popups.

## Decision 3: Validate UI behavior manually alongside existing automated tests

**Decision**: Run `npm test`, then manually verify both dialogs in light and dark themes, including clicking Cancel and pressing Escape.

**Rationale**: The current Node test suite covers CSV/XLSX export logic, not rendered Webview styling or native dialog interaction. A small visual check directly verifies the new requirement without adding a browser automation dependency.

**Alternatives considered**:
- Add a UI test framework: disproportionate to this focused style change and would add a dependency.
- Rely only on existing export tests: would not verify color, contrast, or dialog dismissal.
