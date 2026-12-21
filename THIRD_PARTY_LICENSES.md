# Third-Party Dependency License Review

- **Review date**: 2026-12-21
- **Project license**: MIT, as declared in `package.json` and `LICENSE`
- **Scope**: All 401 package entries in the npm v3 lockfile (133 runtime, 268 development), including transitive and optional platform dependencies.

## Review Method and Outcome

License identifiers were checked against each installed package manifest and lockfile entry. The eight optional VSCE signing packages not installed on this platform were checked against their npm registry metadata at the locked versions. The Microsoft VSCE-SIGN license terms were read directly from the package `LICENSE.txt` files.

No package lacked a license identifier after resolving the optional platform package metadata. The open-source licenses and expressions below permit free use and redistribution subject to their stated notices and conditions. The VSCE-SIGN terms are a separate restricted case: they permit the current Visual Studio Code development/test use, but not redistribution of the tool. Those packages are development-only and are not shipped in the VSIX.

This is a dependency compliance record, not legal advice. Repeat the review whenever dependencies are added, removed, or upgraded, and obtain developer approval before version migrations.

## License Compatibility Decisions

| License identifier or expression | Compatibility review |
|---|---|
| MIT, ISC, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0 | Permissive open-source licenses; compatible with this MIT project when the relevant package notices and license texts are preserved. |
| Apache-2.0 | Permissive open-source license; compatible with MIT when its license and any applicable NOTICE file are preserved. |
| Artistic-2.0, PSF-2.0, Python-2.0 | Open-source licenses with their own terms; compatible as separately licensed dependencies when their license texts and notices are preserved. |
| CC-BY-3.0 | Applies to SPDX exception data; redistribution is permitted with attribution and applicable change notices. |
| CC0-1.0, WTFPL | Permissive alternatives; the selected license terms permit use and redistribution. Preserve the package license notice. |
| (BSD-2-Clause OR MIT OR Apache-2.0), (MIT OR CC0-1.0), (MIT OR GPL-3.0-or-later), (MIT OR WTFPL) | An MIT option is available and selected for this distribution; retain the MIT notice. |
| (MIT AND Zlib) | Both license terms apply; preserve both notices. |
| SEE LICENSE IN LICENSE.txt (Microsoft VSCE-SIGN terms) | Restricted development tooling: terms permit use with Visual Studio Code to develop and test applications, but prohibit redistribution of the tool. These packages are development-only and are not included in the VSIX; retain only in that scope. |

## Locked Dependency Inventory

| Package | Version | Scope | Declared license |
|---|---:|---|---|
| `rc` | 1.2.8 | Development (optional) | `(BSD-2-Clause OR MIT OR Apache-2.0)` |
| `pako` | 1.0.11 | Runtime | `(MIT AND Zlib)` |
| `type-fest` | 4.41.0 | Development | `(MIT OR CC0-1.0)` |
| `jszip` | 3.10.2 | Runtime | `(MIT OR GPL-3.0-or-later)` |
| `expand-template` | 2.0.3 | Development (optional) | `(MIT OR WTFPL)` |
| `tslib` | 2.9.1 | Development | `0BSD` |
| `crc-32` | 1.2.2 | Runtime | `Apache-2.0` |
| `detect-libc` | 2.1.2 | Development (optional) | `Apache-2.0` |
| `ecdsa-sig-formatter` | 1.0.11 | Development | `Apache-2.0` |
| `readdir-glob` | 1.1.3 | Runtime | `Apache-2.0` |
| `spdx-correct` | 3.2.0 | Development | `Apache-2.0` |
| `tunnel-agent` | 0.6.0 | Development (optional) | `Apache-2.0` |
| `validate-npm-package-license` | 3.0.4 | Development | `Apache-2.0` |
| `binaryextensions` | 6.11.0 | Development | `Artistic-2.0` |
| `editions` | 6.22.0 | Development | `Artistic-2.0` |
| `istextorbinary` | 9.5.0 | Development | `Artistic-2.0` |
| `textextensions` | 6.11.0 | Development | `Artistic-2.0` |
| `version-range` | 4.15.0 | Development | `Artistic-2.0` |
| `graceful-fs` | 4.2.12 | Runtime | `BlueOak-1.0.0` |
| `jackspeak` | 3.4.3 | Runtime | `BlueOak-1.0.0` |
| `minimatch` | 10.2.6 | Development | `BlueOak-1.0.0` |
| `minipass` | 7.1.3 | Runtime | `BlueOak-1.0.0` |
| `package-json-from-dist` | 1.0.1 | Runtime | `BlueOak-1.0.0` |
| `path-scurry` | 1.11.1 | Development | `BlueOak-1.0.0` |
| `path-scurry` | 1.11.1 | Runtime | `BlueOak-1.0.0` |
| `path-scurry` | 1.11.1 | Runtime | `BlueOak-1.0.0` |
| `sax` | 1.6.1 | Development | `BlueOak-1.0.0` |
| `boundary` | 2.0.0 | Development | `BSD-2-Clause` |
| `cheerio-select` | 2.1.0 | Development | `BSD-2-Clause` |
| `css-select` | 5.2.2 | Development | `BSD-2-Clause` |
| `css-what` | 6.2.2 | Development | `BSD-2-Clause` |
| `domelementtype` | 2.3.0 | Development | `BSD-2-Clause` |
| `domhandler` | 5.0.3 | Development | `BSD-2-Clause` |
| `domutils` | 3.2.2 | Development | `BSD-2-Clause` |
| `entities` | 4.5.0 | Development | `BSD-2-Clause` |
| `entities` | 6.0.1 | Development | `BSD-2-Clause` |
| `entities` | 7.0.1 | Development | `BSD-2-Clause` |
| `normalize-package-data` | 6.0.2 | Development | `BSD-2-Clause` |
| `nth-check` | 2.1.1 | Development | `BSD-2-Clause` |
| `structured-source` | 4.0.0 | Development | `BSD-2-Clause` |
| `@azu/format-text` | 1.0.2 | Development | `BSD-3-Clause` |
| `buffer-equal-constant-time` | 1.0.1 | Development | `BSD-3-Clause` |
| `duplexer2` | 0.1.4 | Runtime | `BSD-3-Clause` |
| `fast-uri` | 3.1.9 | Development | `BSD-3-Clause` |
| `ieee754` | 1.2.1 | Runtime | `BSD-3-Clause` |
| `qs` | 6.17.2 | Development | `BSD-3-Clause` |
| `table` | 6.10.2 | Development | `BSD-3-Clause` |
| `spdx-exceptions` | 2.5.0 | Development | `CC-BY-3.0` |
| `spdx-license-ids` | 3.0.24 | Development | `CC0-1.0` |
| `@isaacs/cliui` | 8.0.2 | Runtime | `ISC` |
| `boolbase` | 1.0.0 | Development | `ISC` |
| `chownr` | 1.1.4 | Development (optional) | `ISC` |
| `fastq` | 1.20.3 | Development | `ISC` |
| `foreground-child` | 3.3.1 | Runtime | `ISC` |
| `glob` | 10.5.0 | Development | `ISC` |
| `glob` | 10.5.0 | Runtime | `ISC` |
| `glob` | 10.5.0 | Runtime | `ISC` |
| `glob-parent` | 5.1.2 | Development | `ISC` |
| `hosted-git-info` | 4.1.0 | Development | `ISC` |
| `hosted-git-info` | 7.0.2 | Development | `ISC` |
| `inherits` | 2.0.4 | Runtime | `ISC` |
| `ini` | 1.3.8 | Development (optional) | `ISC` |
| `isexe` | 2.0.0 | Runtime | `ISC` |
| `lru-cache` | 10.4.3 | Development | `ISC` |
| `lru-cache` | 10.4.3 | Runtime | `ISC` |
| `lru-cache` | 10.4.3 | Development | `ISC` |
| `lru-cache` | 10.4.3 | Runtime | `ISC` |
| `lru-cache` | 6.0.0 | Development | `ISC` |
| `minimatch` | 5.1.9 | Runtime | `ISC` |
| `minimatch` | 9.0.9 | Development | `ISC` |
| `minimatch` | 9.0.9 | Runtime | `ISC` |
| `minimatch` | 9.0.9 | Runtime | `ISC` |
| `mute-stream` | 0.0.8 | Development | `ISC` |
| `once` | 1.4.0 | Runtime | `ISC` |
| `picocolors` | 1.1.1 | Development | `ISC` |
| `read` | 1.0.7 | Development | `ISC` |
| `saxes` | 5.0.1 | Runtime | `ISC` |
| `semver` | 5.7.3 | Development | `ISC` |
| `semver` | 7.8.6 | Development | `ISC` |
| `signal-exit` | 4.1.0 | Runtime | `ISC` |
| `which` | 2.0.2 | Runtime | `ISC` |
| `wrappy` | 1.0.2 | Runtime | `ISC` |
| `yallist` | 4.0.0 | Development | `ISC` |
| `@azure/abort-controller` | 2.2.0 | Development | `MIT` |
| `@azure/core-auth` | 1.11.0 | Development | `MIT` |
| `@azure/core-client` | 1.11.2 | Development | `MIT` |
| `@azure/core-process` | 1.0.0 | Development | `MIT` |
| `@azure/core-rest-pipeline` | 1.25.1 | Development | `MIT` |
| `@azure/core-tracing` | 1.4.0 | Development | `MIT` |
| `@azure/core-util` | 1.14.0 | Development | `MIT` |
| `@azure/identity` | 4.14.1 | Development | `MIT` |
| `@azure/logger` | 1.4.0 | Development | `MIT` |
| `@azure/msal-browser` | 5.31.2 | Development | `MIT` |
| `@azure/msal-common` | 16.18.0 | Development | `MIT` |
| `@azure/msal-node` | 7.2.4 | Development | `MIT` |
| `@babel/code-frame` | 7.29.17 | Development | `MIT` |
| `@babel/helper-validator-identifier` | 7.29.17 | Development | `MIT` |
| `@fast-csv/format` | 4.3.5 | Runtime | `MIT` |
| `@fast-csv/parse` | 4.3.6 | Runtime | `MIT` |
| `@nodelib/fs.scandir` | 2.1.5 | Development | `MIT` |
| `@nodelib/fs.stat` | 2.0.5 | Development | `MIT` |
| `@nodelib/fs.walk` | 1.2.8 | Development | `MIT` |
| `@pkgjs/parseargs` | 0.11.0 | Runtime (optional) | `MIT` |
| `@secretlint/config-creator` | 10.2.2 | Development | `MIT` |
| `@secretlint/config-loader` | 10.2.2 | Development | `MIT` |
| `@secretlint/core` | 10.2.2 | Development | `MIT` |
| `@secretlint/formatter` | 10.2.2 | Development | `MIT` |
| `@secretlint/node` | 10.2.2 | Development | `MIT` |
| `@secretlint/profiler` | 10.2.2 | Development | `MIT` |
| `@secretlint/resolver` | 10.2.2 | Development | `MIT` |
| `@secretlint/secretlint-formatter-sarif` | 10.2.2 | Development | `MIT` |
| `@secretlint/secretlint-rule-no-dotenv` | 10.2.2 | Development | `MIT` |
| `@secretlint/secretlint-rule-preset-recommend` | 10.2.2 | Development | `MIT` |
| `@secretlint/source-creator` | 10.2.2 | Development | `MIT` |
| `@secretlint/types` | 10.2.2 | Development | `MIT` |
| `@sindresorhus/merge-streams` | 2.3.0 | Development | `MIT` |
| `@textlint/ast-node-types` | 15.7.1 | Development | `MIT` |
| `@textlint/ast-node-types` | 15.8.0 | Development | `MIT` |
| `@textlint/linter-formatter` | 15.7.1 | Development | `MIT` |
| `@textlint/module-interop` | 15.7.1 | Development | `MIT` |
| `@textlint/module-interop` | 15.8.0 | Development | `MIT` |
| `@textlint/resolver` | 15.7.1 | Development | `MIT` |
| `@textlint/types` | 15.7.1 | Development | `MIT` |
| `@textlint/types` | 15.8.0 | Development | `MIT` |
| `@types/node` | 14.18.63 | Runtime | `MIT` |
| `@types/normalize-package-data` | 2.4.4 | Development | `MIT` |
| `@types/sarif` | 2.1.7 | Development | `MIT` |
| `@typespec/ts-http-runtime` | 0.3.11 | Development | `MIT` |
| `@vscode/vsce` | 3.9.2 | Development | `MIT` |
| `agent-base` | 7.1.4 | Development | `MIT` |
| `ajv` | 8.20.0 | Development | `MIT` |
| `ansi-escapes` | 7.3.0 | Development | `MIT` |
| `ansi-regex` | 5.0.1 | Development | `MIT` |
| `ansi-regex` | 5.0.1 | Runtime | `MIT` |
| `ansi-regex` | 5.0.1 | Runtime | `MIT` |
| `ansi-regex` | 5.0.1 | Runtime | `MIT` |
| `ansi-regex` | 5.0.1 | Development | `MIT` |
| `ansi-regex` | 5.0.1 | Runtime | `MIT` |
| `ansi-regex` | 6.6.0 | Runtime | `MIT` |
| `ansi-styles` | 4.3.0 | Runtime | `MIT` |
| `ansi-styles` | 6.2.3 | Runtime | `MIT` |
| `archiver` | 5.3.2 | Runtime | `MIT` |
| `archiver-utils` | 2.1.0 | Runtime | `MIT` |
| `archiver-utils` | 3.0.4 | Runtime | `MIT` |
| `astral-regex` | 2.0.0 | Development | `MIT` |
| `async` | 3.2.6 | Runtime | `MIT` |
| `asynckit` | 0.4.0 | Development | `MIT` |
| `azure-devops-node-api` | 12.5.0 | Development | `MIT` |
| `balanced-match` | 1.0.2 | Development | `MIT` |
| `balanced-match` | 1.0.2 | Runtime | `MIT` |
| `balanced-match` | 1.0.2 | Runtime | `MIT` |
| `balanced-match` | 1.0.2 | Runtime | `MIT` |
| `balanced-match` | 4.0.4 | Development | `MIT` |
| `base64-js` | 1.5.1 | Runtime | `MIT` |
| `bl` | 4.1.0 | Runtime | `MIT` |
| `bluebird` | 3.7.2 | Runtime | `MIT` |
| `brace-expansion` | 2.1.8 | Development | `MIT` |
| `brace-expansion` | 2.1.8 | Runtime | `MIT` |
| `brace-expansion` | 2.1.8 | Runtime | `MIT` |
| `brace-expansion` | 2.1.8 | Runtime | `MIT` |
| `brace-expansion` | 5.1.4 | Development | `MIT` |
| `braces` | 3.0.3 | Development | `MIT` |
| `buffer` | 5.7.1 | Runtime | `MIT` |
| `buffer-crc32` | 0.2.13 | Runtime | `MIT` |
| `bundle-name` | 4.1.1 | Development | `MIT` |
| `call-bind-apply-helpers` | 1.0.2 | Development | `MIT` |
| `call-bound` | 1.0.4 | Development | `MIT` |
| `chalk` | 4.1.2 | Development | `MIT` |
| `chalk` | 5.6.2 | Development | `MIT` |
| `cheerio` | 1.2.0 | Development | `MIT` |
| `cockatiel` | 3.2.1 | Development | `MIT` |
| `color-convert` | 2.0.1 | Runtime | `MIT` |
| `color-name` | 1.1.4 | Runtime | `MIT` |
| `combined-stream` | 1.0.8 | Development | `MIT` |
| `commander` | 12.1.0 | Development | `MIT` |
| `compress-commons` | 4.1.2 | Runtime | `MIT` |
| `core-util-is` | 1.0.3 | Runtime | `MIT` |
| `crc32-stream` | 4.0.3 | Runtime | `MIT` |
| `cross-spawn` | 7.1.2 | Runtime | `MIT` |
| `dayjs` | 1.11.23 | Runtime | `MIT` |
| `debug` | 4.4.3 | Development | `MIT` |
| `decompress-response` | 6.0.0 | Development (optional) | `MIT` |
| `deep-extend` | 0.6.0 | Development (optional) | `MIT` |
| `default-browser` | 5.5.1 | Development | `MIT` |
| `default-browser-id` | 5.0.1 | Development | `MIT` |
| `define-lazy-prop` | 3.0.0 | Development | `MIT` |
| `delayed-stream` | 1.0.0 | Development | `MIT` |
| `dom-serializer` | 2.0.0 | Development | `MIT` |
| `dunder-proto` | 1.0.1 | Development | `MIT` |
| `eastasianwidth` | 0.2.0 | Runtime | `MIT` |
| `emoji-regex` | 8.0.0 | Runtime | `MIT` |
| `emoji-regex` | 9.2.2 | Runtime | `MIT` |
| `emoji-regex` | 9.2.2 | Runtime | `MIT` |
| `encoding-sniffer` | 0.2.1 | Development | `MIT` |
| `end-of-stream` | 1.4.5 | Runtime | `MIT` |
| `environment` | 1.1.0 | Development | `MIT` |
| `es-define-property` | 1.0.1 | Development | `MIT` |
| `es-errors` | 1.3.0 | Development | `MIT` |
| `es-object-atoms` | 1.1.2 | Development | `MIT` |
| `es-set-tostringtag` | 2.1.0 | Development | `MIT` |
| `exceljs` | 4.4.0 | Runtime | `MIT` |
| `fast-csv` | 4.3.6 | Runtime | `MIT` |
| `fast-deep-equal` | 3.1.3 | Development | `MIT` |
| `fast-glob` | 3.3.3 | Development | `MIT` |
| `fill-range` | 7.1.1 | Development | `MIT` |
| `form-data` | 4.0.7 | Development | `MIT` |
| `fs-constants` | 1.0.0 | Runtime | `MIT` |
| `fs-extra` | 11.3.1 | Runtime | `MIT` |
| `fs-extra` | 11.4.1 | Development | `MIT` |
| `function-bind` | 1.1.2 | Development | `MIT` |
| `get-intrinsic` | 1.3.0 | Development | `MIT` |
| `get-proto` | 1.0.1 | Development | `MIT` |
| `github-from-package` | 0.0.0 | Development (optional) | `MIT` |
| `globby` | 14.1.0 | Development | `MIT` |
| `gopd` | 1.2.0 | Development | `MIT` |
| `has-flag` | 4.0.0 | Development | `MIT` |
| `has-symbols` | 1.1.0 | Development | `MIT` |
| `has-tostringtag` | 1.0.2 | Development | `MIT` |
| `hasown` | 2.0.4 | Development | `MIT` |
| `htmlparser2` | 10.1.0 | Development | `MIT` |
| `http-proxy-agent` | 7.0.2 | Development | `MIT` |
| `https-proxy-agent` | 7.0.6 | Development | `MIT` |
| `iconv-lite` | 0.6.3 | Development | `MIT` |
| `ignore` | 7.0.17 | Development | `MIT` |
| `immediate` | 3.0.6 | Runtime | `MIT` |
| `index-to-position` | 1.2.0 | Development | `MIT` |
| `is-docker` | 3.0.0 | Development | `MIT` |
| `is-extglob` | 2.1.1 | Development | `MIT` |
| `is-fullwidth-code-point` | 3.0.0 | Runtime | `MIT` |
| `is-glob` | 4.0.3 | Development | `MIT` |
| `is-in-ssh` | 1.0.0 | Development | `MIT` |
| `is-inside-container` | 1.0.0 | Development | `MIT` |
| `is-number` | 7.0.0 | Development | `MIT` |
| `is-wsl` | 3.1.1 | Development | `MIT` |
| `isarray` | 1.0.0 | Runtime | `MIT` |
| `isarray` | 1.0.0 | Runtime | `MIT` |
| `isarray` | 1.0.0 | Runtime | `MIT` |
| `isarray` | 1.0.0 | Runtime | `MIT` |
| `js-tokens` | 4.0.0 | Development | `MIT` |
| `js-yaml` | 4.3.3 | Development | `MIT` |
| `js-yaml` | 5.6.0 | Development | `MIT` |
| `json-schema-traverse` | 1.0.0 | Development | `MIT` |
| `json5` | 2.2.3 | Development | `MIT` |
| `jsonc-parser` | 3.3.1 | Development | `MIT` |
| `jsonfile` | 6.2.1 | Runtime | `MIT` |
| `jsonwebtoken` | 9.0.3 | Development | `MIT` |
| `jwa` | 2.0.1 | Development | `MIT` |
| `jws` | 4.0.1 | Development | `MIT` |
| `keytar` | 7.9.0 | Development (optional) | `MIT` |
| `lazystream` | 1.0.1 | Runtime | `MIT` |
| `leven` | 3.1.0 | Development | `MIT` |
| `lie` | 3.3.0 | Runtime | `MIT` |
| `linkify-it` | 5.0.2 | Development | `MIT` |
| `lodash` | 4.18.1 | Development | `MIT` |
| `lodash.defaults` | 4.2.0 | Runtime | `MIT` |
| `lodash.difference` | 4.5.0 | Runtime | `MIT` |
| `lodash.escaperegexp` | 4.1.2 | Runtime | `MIT` |
| `lodash.flatten` | 4.4.0 | Runtime | `MIT` |
| `lodash.groupby` | 4.6.0 | Runtime | `MIT` |
| `lodash.includes` | 4.3.0 | Development | `MIT` |
| `lodash.isboolean` | 3.0.3 | Runtime | `MIT` |
| `lodash.isequal` | 4.5.0 | Runtime | `MIT` |
| `lodash.isfunction` | 3.0.9 | Runtime | `MIT` |
| `lodash.isinteger` | 4.0.4 | Development | `MIT` |
| `lodash.isnil` | 4.0.0 | Runtime | `MIT` |
| `lodash.isnumber` | 3.0.3 | Development | `MIT` |
| `lodash.isplainobject` | 4.0.6 | Runtime | `MIT` |
| `lodash.isstring` | 4.0.1 | Development | `MIT` |
| `lodash.isundefined` | 3.0.1 | Runtime | `MIT` |
| `lodash.once` | 4.1.1 | Development | `MIT` |
| `lodash.union` | 4.6.0 | Runtime | `MIT` |
| `lodash.uniq` | 4.5.0 | Runtime | `MIT` |
| `markdown-it` | 14.3.3 | Development | `MIT` |
| `math-intrinsics` | 1.1.0 | Development | `MIT` |
| `mdurl` | 2.1.0 | Development | `MIT` |
| `merge2` | 1.4.1 | Development | `MIT` |
| `micromatch` | 4.0.8 | Development | `MIT` |
| `mime` | 1.6.0 | Development | `MIT` |
| `mime-db` | 1.52.0 | Development | `MIT` |
| `mime-types` | 2.1.35 | Development | `MIT` |
| `mimic-response` | 3.1.0 | Development (optional) | `MIT` |
| `minimist` | 1.2.8 | Development (optional) | `MIT` |
| `mkdirp-classic` | 0.5.3 | Development (optional) | `MIT` |
| `ms` | 2.1.3 | Development | `MIT` |
| `napi-build-utils` | 2.0.0 | Development (optional) | `MIT` |
| `node-abi` | 3.104.0 | Development (optional) | `MIT` |
| `node-addon-api` | 4.3.0 | Development (optional) | `MIT` |
| `node-int64` | 0.4.0 | Runtime | `MIT` |
| `node-sarif-builder` | 3.2.0 | Development | `MIT` |
| `normalize-path` | 3.0.0 | Runtime | `MIT` |
| `object-inspect` | 1.14.0 | Development | `MIT` |
| `open` | 11.0.4 | Development | `MIT` |
| `p-map` | 7.1.2 | Development | `MIT` |
| `parse-json` | 8.3.0 | Development | `MIT` |
| `parse-semver` | 1.1.1 | Development | `MIT` |
| `parse5` | 7.3.0 | Development | `MIT` |
| `parse5-htmlparser2-tree-adapter` | 7.1.0 | Development | `MIT` |
| `parse5-parser-stream` | 7.1.2 | Development | `MIT` |
| `path-key` | 3.1.1 | Runtime | `MIT` |
| `path-type` | 6.0.0 | Development | `MIT` |
| `pend` | 1.2.0 | Development | `MIT` |
| `picomatch` | 2.3.2 | Development | `MIT` |
| `pluralize` | 2.0.0 | Development | `MIT` |
| `pluralize` | 8.0.0 | Development | `MIT` |
| `powershell-utils` | 0.2.1 | Development | `MIT` |
| `prebuild-install` | 7.1.3 | Development (optional) | `MIT` |
| `process-nextick-args` | 2.0.1 | Runtime | `MIT` |
| `pump` | 3.0.4 | Development (optional) | `MIT` |
| `punycode.js` | 2.3.1 | Development | `MIT` |
| `queue-microtask` | 1.2.3 | Development | `MIT` |
| `rc-config-loader` | 4.2.0 | Development | `MIT` |
| `read-pkg` | 9.0.1 | Development | `MIT` |
| `readable-stream` | 2.3.8 | Runtime | `MIT` |
| `readable-stream` | 2.3.8 | Runtime | `MIT` |
| `readable-stream` | 2.3.8 | Runtime | `MIT` |
| `readable-stream` | 2.3.8 | Runtime | `MIT` |
| `readable-stream` | 3.6.2 | Runtime | `MIT` |
| `require-from-string` | 2.0.2 | Development | `MIT` |
| `reusify` | 1.1.0 | Development | `MIT` |
| `run-applescript` | 7.1.0 | Development | `MIT` |
| `run-parallel` | 1.2.0 | Development | `MIT` |
| `safe-buffer` | 5.1.2 | Runtime | `MIT` |
| `safe-buffer` | 5.1.2 | Runtime | `MIT` |
| `safe-buffer` | 5.1.2 | Runtime | `MIT` |
| `safe-buffer` | 5.1.2 | Runtime | `MIT` |
| `safe-buffer` | 5.2.1 | Runtime | `MIT` |
| `safer-buffer` | 2.1.2 | Development | `MIT` |
| `secretlint` | 10.2.2 | Development | `MIT` |
| `setimmediate` | 1.0.5 | Runtime | `MIT` |
| `shebang-command` | 2.0.0 | Runtime | `MIT` |
| `shebang-regex` | 3.0.0 | Runtime | `MIT` |
| `side-channel` | 1.1.1 | Development | `MIT` |
| `side-channel-list` | 1.0.1 | Development | `MIT` |
| `side-channel-map` | 1.0.1 | Development | `MIT` |
| `side-channel-weakmap` | 1.0.2 | Development | `MIT` |
| `simple-concat` | 1.0.1 | Development (optional) | `MIT` |
| `simple-get` | 4.0.1 | Development (optional) | `MIT` |
| `slash` | 5.1.0 | Development | `MIT` |
| `slice-ansi` | 4.0.0 | Development | `MIT` |
| `spdx-expression-parse` | 3.0.1 | Development | `MIT` |
| `string_decoder` | 1.1.1 | Runtime | `MIT` |
| `string_decoder` | 1.1.1 | Runtime | `MIT` |
| `string_decoder` | 1.1.1 | Runtime | `MIT` |
| `string_decoder` | 1.1.1 | Runtime | `MIT` |
| `string_decoder` | 1.4.0 | Runtime | `MIT` |
| `string-width` | 4.2.3 | Runtime | `MIT` |
| `string-width` | 5.1.2 | Runtime | `MIT` |
| `string-width` | 5.1.2 | Runtime | `MIT` |
| `string-width-cjs` | 4.2.3 | Runtime | `MIT` |
| `strip-ansi` | 6.0.1 | Development | `MIT` |
| `strip-ansi` | 6.0.1 | Runtime | `MIT` |
| `strip-ansi` | 6.0.1 | Runtime | `MIT` |
| `strip-ansi` | 6.0.1 | Development | `MIT` |
| `strip-ansi` | 6.0.1 | Runtime | `MIT` |
| `strip-ansi` | 7.2.0 | Runtime | `MIT` |
| `strip-ansi-cjs` | 6.0.1 | Runtime | `MIT` |
| `strip-json-comments` | 2.0.1 | Development (optional) | `MIT` |
| `supports-color` | 7.2.0 | Development | `MIT` |
| `supports-hyperlinks` | 3.2.0 | Development | `MIT` |
| `tar-fs` | 2.1.6 | Development (optional) | `MIT` |
| `tar-stream` | 2.2.0 | Runtime | `MIT` |
| `terminal-link` | 4.0.0 | Development | `MIT` |
| `text-table` | 0.2.0 | Development | `MIT` |
| `tmp` | 0.2.7 | Runtime | `MIT` |
| `to-regex-range` | 5.0.1 | Development | `MIT` |
| `tunnel` | 0.0.6 | Development | `MIT` |
| `typed-rest-client` | 1.8.11 | Development | `MIT` |
| `uc.micro` | 2.1.0 | Development | `MIT` |
| `underscore` | 1.13.8 | Development | `MIT` |
| `undici` | 7.30.5 | Development | `MIT` |
| `unicorn-magic` | 0.1.0 | Development | `MIT` |
| `unicorn-magic` | 0.3.0 | Development | `MIT` |
| `universalify` | 2.0.1 | Runtime | `MIT` |
| `unzipper` | 0.12.5 | Runtime | `MIT` |
| `url-join` | 4.0.1 | Development | `MIT` |
| `util-deprecate` | 1.0.2 | Runtime | `MIT` |
| `uuid` | 11.1.1 | Runtime | `MIT` |
| `whatwg-encoding` | 3.1.1 | Development | `MIT` |
| `whatwg-mimetype` | 4.0.0 | Development | `MIT` |
| `wrap-ansi` | 8.1.0 | Runtime | `MIT` |
| `wrap-ansi-cjs` | 7.0.0 | Runtime | `MIT` |
| `wsl-utils` | 1.0.1 | Development | `MIT` |
| `xml2js` | 0.5.0 | Development | `MIT` |
| `xmlbuilder` | 11.0.1 | Development | `MIT` |
| `xmlchars` | 2.2.0 | Runtime | `MIT` |
| `yauzl` | 3.4.0 | Development | `MIT` |
| `yazl` | 2.5.1 | Development | `MIT` |
| `zip-stream` | 4.1.1 | Runtime | `MIT` |
| `argparse` | 3.0.4 | Development | `PSF-2.0` |
| `argparse` | 2.0.1 | Development | `Python-2.0` |
| `@vscode/vsce-sign` | 2.1.1 | Development | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-alpine-arm64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-alpine-x64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-darwin-arm64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-darwin-x64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-linux-arm` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-linux-arm64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-linux-x64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-win32-arm64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@vscode/vsce-sign-win32-x64` | 2.0.8 | Development (optional) | `SEE LICENSE IN LICENSE.txt` |
| `@azu/style-format` | 1.0.1 | Development | `WTFPL` |

