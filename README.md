# Task 5 — Software Improvement, Debugging & UI/UX

> Status: **Implemented.** Changes are committed on branch `improvements` of the Zettlr fork (https://github.com/ibrokhimel/Zettlr/tree/improvements). Some UI items are verified manually only (see Limitations).

**Application:** [Zettlr](https://github.com/Zettlr/Zettlr) 4.11.0. Zettlr is an Electron + Vue 3 + CodeMirror 6 Markdown editor for academic writing, with about 90.5k lines of TS/Vue in `source/`. License: GPL-3.0.
**Baseline:** upstream commit `9515a50` (2026-11-26). See [`docs/UPSTREAM.md`](docs/UPSTREAM.md).
**Diff of all work:** `git -C upstream diff 9515a50..improvements` (97 files, +4164 / −2854).

## Results at a glance

| Metric | Baseline (`9515a50`) | After (`improvements`) | Evidence |
|---|---|---|---|
| Unit tests (Windows) | 410 passing, **12 failing** | **500 passing, 0 failing** | `docs/baseline-tests.txt`, `docs/after-tests.txt` |
| New test cases | — | +90 (5 new spec files) | `upstream/test/*.spec.ts` |
| `vue-tsc` type errors | 0 | 0 | `docs/baseline-lint-types.txt`, `docs/after-lint-types.txt` |
| ESLint | 0 errors, 98 warnings | 0 errors, 98 warnings (no new warnings) | `docs/baseline-lint-code.txt`, `docs/after-lint-code.txt` |
| Failed save reported as "saved" (data loss) | yes | no | R1/T1, manual check |
| Modal error boxes per failed autosave | 1 per autosave | 0. One inline notice and one notification instead | U2 |
| Word "Home" top-10 actions visible in the toolbar | 3/10 | 10/10 | `docs/COMPARISON-WORD.md` |
| Save As / Reopen closed tab | missing | present | U4, U5 |
| Unsaved-changes prompt after a failed save | none, edits lost | asks Save / Discard / Cancel | `docs/VERIFICATION.md` 1b |
| Toolbar overflow arrows with accessible name | 0/2 | 2/2 | U6 |
| Keyboard-reachable checkboxes/radios in Preferences | 0/6 (`display:none`) | 6/6 | `docs/VERIFICATION.md` 7 |

## Demo

- Script for a live demo or a recording, original vs. modified side by side: [`demo/DEMO-SCRIPT.md`](demo/DEMO-SCRIPT.md).
- Sample workspace used in the script: `demo/sample-workspace/`.
- Observed before/after results of every scene: [`docs/VERIFICATION.md`](docs/VERIFICATION.md), with screenshots in `docs/screenshots/before-after/`.
- Screenshots of the modified UI (light/dark): [`docs/screenshots/ui-v2.1/`](docs/screenshots/ui-v2.1/).
- Design source for the UI pass: `docs/design/zettlr-ui.pen` (exports in `docs/design/export/`).

## Setup and execution

Prerequisites: Windows 11 (also works on macOS/Linux), Git, **Node 22+** (tested on 26.13.0), and Yarn 4 through Corepack.

```powershell
npm i -g corepack ; corepack enable        # Node 25+ no longer bundles corepack
git clone https://github.com/ibrokhimel/Zettlr.git upstream
cd upstream
git checkout improvements                   # or: git checkout 9515a50 for the original
yarn install
yarn start                                  # dev build of the app (add --clean for a fresh profile)
yarn test                                   # mocha unit tests
yarn lint:types ; yarn lint:code            # vue-tsc + ESLint
```

To compare against the original, run `git checkout 9515a50` and then `yarn start`. Return with `git checkout improvements`. Both versions share the same `node_modules`, so no reinstall is needed.

## Research summary

1. **Choosing the app.** The brief needs someone else's non-trivial code, so my own repos were excluded. Zettlr was picked for four reasons: it is actively maintained, it has a real test suite, it spans Electron main/renderer, Vue, CodeMirror and Pandoc, and its users lose data when the file layer misbehaves.
2. **Baseline.** I ran the test suite, type check, linter and app launch on Windows before changing anything (`docs/baseline-*.txt`, `docs/app-start.log`). The baseline already had 12 failing tests on Windows.
3. **Code audit.** I read the document/save pipeline, the file-system layer (FSAL), the citation loader, the workspace store and the editor commands. Each problem is traced to the line that causes it in [`docs/FINDINGS.md`](docs/FINDINGS.md) (R1–R7 reliability, P1 performance, U1–U4 usability).
4. **UX benchmark.** I compared Zettlr feature by feature with Microsoft Word, which is what most new users come from: [`docs/COMPARISON-WORD.md`](docs/COMPARISON-WORD.md). Zettlr beats Word on citations, linking and export. It is weakest on discoverability (D+: no heading, list or undo buttons) and file-safety basics (no Save As, no reopen tab, unsafe save-error handling).
5. **Selection.** I prioritised what loses data first, then what blocks new users, and preferred small fixes that can be tested.

### Most important findings

| ID | Severity | Problem | Root cause |
|---|---|---|---|
| R1 | High | After a failed save (read-only file, locked by OneDrive/antivirus, disk full), the main process treats the file as saved. Closing the tab or quitting then discards the edits without a prompt, even though the tab still shows the "modified" dot. | `saveFile()` sets `lastSavedVersion = currentVersion` **before** the write and never rolls it back. `_ignoreChanges` also leaks, and stats are counted for writes that never happened. |
| R3 | Medium | `/notes-old/x.md` is treated as being inside workspace `/notes`. Moving `/notes` into `/notes-old` is refused, collapsing one folder hides the other, and so on (9 sites). | Containment checked with `child.startsWith(parent)`. Related: `splice(indexOf(...), 1)` with `-1` deletes the **last** element. |
| R4 | High on Windows | Citation PDF attachments from Zotero/JabRef open the wrong path (`C:\Users\…` becomes `\Users\…`). | JabRef `file` field parsed with `split(':')[1]`, which cuts at the drive-letter colon. The same code is duplicated in two files. |
| R5 | Medium | `safe-file:////…` URIs on Windows (treated as a network share, issue #5495). Causes 10 of the 12 failing tests. | `/` always prepended on win32. |
| — | Medium | Inserting a footnote at the start of an empty note throws `RangeError: Invalid line number 0`. "Remove blockquote" never works. | Off-by-one line lookup. Invalid regex quantifier `{,3}`. |
| U1 | Medium | Unsaved-changes dialog answers "Do you want to save them first?" with *Yes / No / Cancel*. | Labels that are not verbs, against Apple HIG and Microsoft guidelines. |
| U2 | Medium | Every failed autosave opens a blocking modal with a raw `EPERM: operation not permitted…`. | `dialog.showErrorBox` in the save path. |
| — | Medium | A Word user has no visible way to make a heading, a list, bold text or undo. | The toolbar only exposes power-user insertions. |
| — | Low | Every control type has its own hard-coded greys. Windows dark mode paints every button grey. Checkbox and switch inputs are `display:none`, so the keyboard cannot reach them. | No design tokens; per-platform `generic.css`. |

## Technical decisions

All changes are on the `improvements` branch. The full list with files is in [`docs/CHANGES.md`](docs/CHANGES.md).

| # | Change | Why this way |
|---|---|---|
| T1 | `saveFile()` updates `lastSavedVersion`, statistics and `_ignoreChanges` only **after** a successful write, and rolls back on failure. | Fixes the data-loss path at its source. The document stays "modified", so the existing close/quit prompts protect the user again. |
| T2 | New `isPathInside(child, parent)` helper: segment-aware, case-insensitive on Windows. It replaces 10 `startsWith` checks in 7 files. | One tested helper fixes the whole class of bug, instead of patching 10 sites one by one. 22 unit tests. |
| T3/T4 | Fixed `splice(-1, 1)` in the workspace store. `consolidateRootPaths` now filters instead of splicing while iterating. | Both silently dropped the wrong entries. |
| T5 | New shared `parseFileField()` for JabRef/Zotero `file` fields. It handles drive letters, escaped `\:` `\;` `\\` and a BibLaTeX U+205F artefact. Both extractors use it. | Removes duplicated parsing code and makes the edge cases unit-testable (24 tests). |
| T6 | `makeValidUri` only prepends `/` when it is missing. | Fixes 10 failing tests and malformed URIs on Windows. |
| T7–T8 | Fixed the log message. Path separators in tests are now OS-independent. | Fixes the other 2 failing tests. The suite is now green on Windows. |
| T9–T10 | Fixed the `removeBlockMarkup` regex and footnote insertion at document start. | Both bugs found during manual testing. Regression tests fail before the fix and pass after. |
| — | New helpers are **pure modules** (`classify-save-error.ts`, `closed-tab-history.ts`, `toolbar-commands.ts`, `heading-level-at.ts`, `parse-file-field.ts`, `is-path-inside.ts`). | They run under mocha without Electron, so the new behaviour is covered by fast unit tests. |
| — | Design tokens in `tokens.css`. The shared control base in `generic.css` uses `:where()` (zero specificity). | Components can still refine the base styles. Removing the per-platform blocks makes all windows consistent without rewriting 30 components. |

**Considered and not done:** atomic writes (R2: temp file + `rename`). The rename changes how chokidar reports events (unlink/add instead of change), and that interacts with `_ignoreChanges`. It is too risky without integration tests, so it is documented as a candidate. The related-files sidebar rewrite (P1, O(n²)) is analysed but not implemented.

## UI/UX decisions

| # | Change | Problem it solves |
|---|---|---|
| U1 | Unsaved-changes dialog: **Save changes / Discard changes / Cancel**. Same wording as the quit dialog; translated in 32 of 33 locales. | "No" next to a data-loss action is easy to misclick. Verb labels say what will happen. |
| U2 | Save failure shows a **persistent inline notice** with a plain-language reason for 5 error classes ("The file is currently in use by another program.", "There is not enough free space on the disk.", …), **Retry**, **Save as…** and **Details**. It sends one native notification instead of a modal per autosave. | The old modal blocked typing, repeated on every autosave, showed raw Node errors and offered no way out. The new notice says what happened and what the user can do. |
| U3 | Formatting toolbar: Undo/Redo, a **heading-style menu that shows the heading at the cursor**, Bold/Italic, bulleted, numbered and task lists, link/image/table/footnote/comment, and an "Insert…" menu. Grouped with dividers. Each group can be hidden in Preferences. | Discoverability for users coming from Word (3/10 → 10/10 common actions visible) without taking power-user features away. Hiding groups keeps the minimal look for those who want it. |
| U4 | **Save As…** in the File menu, `Ctrl/Cmd+Shift+S`, and in the save-error notice. | It was missing entirely (Word grade F). It is also the natural way out of a failed save. |
| U5 | **Reopen closed tab** in the Window menu and tab context menu. The shortcut is customizable, default `Ctrl/Cmd+Shift+R` (`Ctrl+Shift+T` is already "Filter files"). | Closing a tab by accident cannot be undone in the original (issue #5741). |
| U6 / W2 | Accessible names on the toolbar scroll arrows. Checkbox, radio and switch inputs are visually hidden instead of `display:none`. | Screen-reader and keyboard users can now reach and identify these controls. |
| V1–V13 | Design tokens (23 colours light/dark, 4 radii, 28px controls, one easing curve, `prefers-reduced-motion`). One control anatomy for all toolbar controls. Tooltips show key caps ("Bold Ctrl B"). The clicked formatting button gets a brief tint as confirmation. Restyled tabs (modified dot turns into × on hover), file tree, sidebar and status bar. | Visual feedback and consistency: before, each control type had its own greys and hover states. Shortcuts were hidden in tooltip text. Clicking a format button gave no feedback when nothing visible changed. |
| W1–W6 | One control language across every window: Preferences, popovers, search, tag manager, log viewer, onboarding. Primary actions are marked. | Secondary windows used Windows-10-era bevels and square 2px borders that clashed with the main window. |

Kept on purpose: editor syntax themes, chart colours, theme previews and other *content* colours. Zettlr remains a Markdown editor. The toolbar inserts Markdown and does not hide it.

## Testing and verification

- **Automated:** `yarn test` gives **500 passing, 0 failing** on Windows (baseline: 410 passing, 12 failing). New spec files:
  `is-path-inside.spec.ts` (22), `parse-file-field.spec.ts` (24), `toolbar-commands.spec.ts` (incl. 2 footnote regression tests), `classify-save-error.spec.ts` (9), `closed-tab-history.spec.ts` (7).
- **Static checks:** `vue-tsc` 0 errors. ESLint 0 errors, and the 98 warnings are unchanged from baseline (`docs/after-lint-*.txt`).
- **App launch:** the modified build starts without runtime errors (`docs/app-start-modified.log`, `app-start-ui.log`).
- **Visual:** screenshots of the running app taken over Chrome DevTools Protocol and compared with the design frames (`docs/screenshots/ui-v2.1/`).
- **Before/after in the running app:** every demo scene was run on **both** builds and driven by script. Real input events went over the Chrome DevTools Protocol, and every native dialog was recorded with its exact text and buttons through the main-process inspector. Results are in [`docs/VERIFICATION.md`](docs/VERIFICATION.md), screenshots in `docs/screenshots/before-after/`, and the scripts in `demo/automation/`. Highlights: the original showed 2 modal error boxes for 2 autosaves and then closed the tab without asking, losing the edits. The improved build showed 0 modals and 1 notification, then asked before closing. Retry and Save As both recovered the text.

## External software, libraries and services

| Name | Version | Role | Own work vs external |
|---|---|---|---|
| Zettlr | 4.11.0 @ `9515a50` | The application being improved | External (GPL-3.0). My work is the diff `9515a50..improvements`. |
| Electron | ^44.10.2 | Desktop runtime | External, unchanged |
| Vue 3 / Pinia | ^3.5.45 / ^4.1.0 | Renderer UI and state | External, unchanged |
| CodeMirror 6 | `@codemirror/view` ^6.43.15 | Editor | External, unchanged |
| chokidar, citeproc | ^6.0.0, ^2.4.63 | File watching, citations | External, unchanged |
| Mocha, vue-tsc, ESLint | ^12.0.3, ^3.3.14, ^10.14.0 | Tests, type check, lint | External tooling. Test files listed above are my own. |
| Yarn (Corepack), Node.js | 4.11.0, 26.13.0 | Build tooling | External |
| Pencil / pen.dev | — | UI mock-ups (`docs/design/zettlr-ui.pen`) | External tool, my own design |
| Claude Code (Anthropic) | — | AI-assisted code reading, implementation and documentation | AI assistance. All changes reviewed and explained by the author. |

No API keys or external services are needed to run the app or the tests.

## Limitations and incomplete functionality

- T1 (save rollback), U1, U2, U4 and U5 are verified by the scripted app run in `docs/VERIFICATION.md`, not by tests in the repo's suite. The pure logic they use is unit-tested. The CDP scripts are a one-off harness and are not wired into `yarn test`.
- The Pomodoro and background-tasks toolbar buttons have no accessible name (upstream issue, not fixed).
- **Not implemented:** atomic writes (R2), the related-files performance fix (P1), remembering expanded folders across restarts (U3 in findings), and parenting the unsaved-changes dialog to the owning window.
- **Motion not built:** FLIP tab reorder, sidebar slide, staggered tree reveal, Retry spinner → checkmark, and animations for native OS dialogs and notifications.
- One locale (33rd) has no translation for the new dialog labels and falls back to English.
- Tested on Windows 11 only. The macOS menu was edited (`menu.darwin.ts`) but not run on a Mac.
- Before/after screenshots exist for scenes 1, 3 and 7 only. The other differences are recorded as text in `docs/VERIFICATION.md`.

## Next steps

1. Atomic save (temp file + rename) with a chokidar integration test. About 1 day.
2. Playwright/Electron end-to-end tests for save-failure, Save As and reopen tab. About 1 day.
3. Pure `computeRelatedFiles()` with a `Map`, a stale-result guard and a benchmark (P1). About ½ day.
4. Persist expanded folders (#6265) and parent dialogs to the owning window. About ½ day.
5. Split the branch into upstream-sized PRs (the test fixes T6–T8 and the path helper T2 are good first candidates).
