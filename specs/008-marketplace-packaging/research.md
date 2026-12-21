# Research: Marketplace Identity and Packaging

## Decisions

### Keep VSIX creation in `@vscode/vsce`

- **Decision**: Continue using the existing `@vscode/vsce` `createVSIX` API from `scripts/package-vsix.js`.
- **Rationale**: VS Code documents `vsce` as its tool for packaging extensions into installable VSIX files. The project already uses this library and writes to `builds/` with a filename derived from the manifest name and version.
- **Alternatives considered**: Assemble a VSIX archive directly, which would duplicate the extension packaging format and validation performed by `vsce`.
- **Source**: [VS Code extension publishing and packaging guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).

### Run tests through the existing `vscode:prepublish` hook

- **Decision**: Keep `npm test` as the `vscode:prepublish` script and let the existing VSIX packaging operation run that hook before creating the artifact.
- **Rationale**: The project already maps `vscode:prepublish` to `npm test`. The installed `@vscode/vsce` package runs this script before its package operation; a failing script prevents packaging from continuing.
- **Alternatives considered**: Run a separate test command before `createVSIX`, which would duplicate the existing prepublish test run.
- **Source**: [VS Code extension publishing and packaging guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension); local package behavior in `node_modules/@vscode/vsce/out/package.js`.

### Treat package versions as one release identity

- **Decision**: Compare the package manifest version with both root version fields in `package-lock.json`. When they differ, show the user both versions and offer to align the lower one to the higher one. On acceptance, update only the lower version value(s) and continue; on refusal, stop before VSIX creation.
- **Rationale**: npm documents that the lockfile version matches the package manifest version. The project's lockfile v3 repeats the root package version in both the top-level `version` field and `packages[""].version`. Explicit confirmation avoids silently editing release metadata.
- **Alternatives considered**: Always trust `package.json`, which can leave the lockfile inconsistent; automatically choose the higher version without confirmation, which would mutate release metadata unexpectedly; abort on every mismatch, which does not follow the requested confirmation workflow.
- **Source**: [npm package-lock.json documentation](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json).

### Preserve VSCE's manifest-derived package naming and include required assets

- **Decision**: Keep the output path `builds/<name>-<version>.vsix` and validate that the package contains the manifest, README, and icon.
- **Rationale**: The current script derives the filename from `package.json`; `.vscodeignore` excludes `builds/`, tests, and development files while leaving the README and `media/icon.png` available to the package.
- **Alternatives considered**: A second independent package-name configuration, which could drift from the manifest; hand-maintained file lists, which could omit user-facing assets.
- **Source**: [VS Code extension publishing and packaging guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension); project files `scripts/package-vsix.js`, `.vscodeignore`, `README.md`, and `package.json`.

## Resolved Technical Context

- The project is a JavaScript/CommonJS VS Code extension with `@vscode/vsce` already installed.
- `npm test` is the project test command and is already configured as `vscode:prepublish`.
- The package output directory is `builds/`; generated VSIX files are ignored by `.gitignore` and `.vscodeignore`.
- The release workflow packages a local artifact only; Marketplace account setup, credentials, and publication remain out of scope.
