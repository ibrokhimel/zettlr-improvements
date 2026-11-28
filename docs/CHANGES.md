# Changes made on branch `improvements` (vs upstream `9515a50`)

Status legend: ✅ implemented + tested · 🧪 implemented, manual check pending

## Technical (reliability)

| # | Change | Files | Evidence |
|---|---|---|---|
| T1 | Failed save no longer marks the document as saved; rollback of version, `_ignoreChanges` cleanup, statistics only after success | `app/service-providers/documents/index.ts` (`saveFile`) | 🧪 manual: read-only file |
| T2 | `isPathInside()` helper (segment-aware, Windows case-insensitive) replacing 10 `startsWith` containment checks | `common/util/is-path-inside.ts` + 7 call-site files | ✅ `test/is-path-inside.spec.ts` (22 tests) |
| T3 | `workspace-store` no longer removes the last element when a path is missing (`splice(-1, 1)`) | `pinia/workspace-store.ts` | code fix |
| T4 | `consolidateRootPaths`: `slice` → filter (nested workspaces were never removed); no more splice-while-iterating | `app/service-providers/config/index.ts` | code fix |
| T5 | Shared JabRef/Zotero `file` field parser preserving Windows drive letters, escaped `\:` `\;` `\\`, BibLaTeX U+205F artefact; `fileDirectory` with drive letters | `citeproc/util/parse-file-field.ts`, both extractors | ✅ `test/parse-file-field.spec.ts` (24 tests) |
| T6 | `makeValidUri` only prepends `/` on Windows when missing | `common/util/make-valid-uri.ts` | ✅ 10 previously failing tests |
| T7 | Log message `undefined attachments` fixed | `citeproc/util/database-loader.ts` | code fix |
| T8 | Tests made OS-independent (path separators) | `test/database-loader.spec.ts`, `test/extract-bibtex-attachments.spec.ts` | ✅ 2 previously failing tests |
| T10 | Inserting a footnote at the very start of the document (e.g., an empty note) threw `RangeError: Invalid line number 0 in 1-line document` (pre-existing upstream bug, found during manual testing) | `markdown-editor/commands/footnotes.ts` | ✅ 2 tests in `test/toolbar-commands.spec.ts` (fail before, pass after) |
| T9 | `removeBlockMarkup` used invalid quantifier `{,3}` → blockquotes never removed | `markdown-editor/commands/markdown.ts` | ✅ `test/toolbar-commands.spec.ts` |

## UI/UX

| # | Change | Files | Evidence |
|---|---|---|---|
| U1 | Unsaved-changes dialog: "Yes/No/Cancel" → "Save changes/Discard changes/Cancel" (same wording as quit dialog, translated in 32/33 locales) | `windows/dialog/ask-save-changes.ts` | 🧪 |
| U2 | Save failure: persistent inline notice (plain-language reason, Retry, Save As…, Details) + one native notification instead of a modal per autosave | `win-main/SaveErrorNotice.vue`, `common/util/classify-save-error.ts`, documents provider, `pinia/document-tree-store.ts` | ✅ `test/classify-save-error.spec.ts` (9) + 🧪 |
| U3 | Formatting toolbar: Undo/Redo, heading-style dropdown that reflects the heading at the cursor, Bold/Italic, bulleted/numbered/task lists, link/image/table/footnote/comment, "Insert …" menu (blockquote, rule, highlight, strikethrough, code, Pandoc div/span); grouped with dividers; tooltips show shortcuts; each group can be hidden in Preferences | `win-main/App.vue`, `common/vue/window/WindowToolbar.vue`, `toolbar-controls/SelectControl.vue`, `toolbar-controls/DividerControl.vue`, `markdown-editor/commands/toolbar-commands.ts`, `markdown-editor/util/heading-level-at.ts`, `applyParagraph` | ✅ `test/toolbar-commands.spec.ts` (15) + 🧪 |
| U4 | Save As… (File menu, Ctrl/Cmd+Shift+S, button in save-error notice) | documents provider `saveFileAs`, `menu.win32.ts`, `menu.darwin.ts`, `MainEditor.vue` | 🧪 |
| U5 | Reopen closed tab (Window menu, tab context menu, customizable shortcut, default Ctrl/Cmd+Shift+R because Ctrl+Shift+T is "Filter files") | `documents/closed-tab-history.ts`, documents provider, menus, `menu/shortcuts.ts`, preferences, `DocumentTabs.vue` | ✅ `test/closed-tab-history.spec.ts` (7) + 🧪 |
| U6 | Toolbar scroll arrows got accessible names | `WindowToolbar.vue` | code fix |

## UI v2.1 (design tokens + unslop pass), built from `docs/design/zettlr-ui.pen`

Root cause of the "different button backgrounds" complaint: each toolbar control type hard-coded its own greys (`rgb(230)` hover in `WindowToolbar.vue`, `rgb(200)` + border in `ThreeWayToggle.vue`, `rgb(215)` + `currentColor` border in `ToggleControl.vue`), and the platform stylesheet `generic.css` (`body.win32.dark button`) painted every `<button>` grey.

| # | Change | Files |
|---|---|---|
| V1 | Design tokens (23 colors light/dark, radii 4/6/8/10, 28px controls/rows, one easing curve + 3 durations, reduced-motion overrides) | `window-register/assets/tokens.css` (new), `main.css` |
| V2 | One control anatomy for all toolbar controls (28px, radius 8, transparent at rest, hover/pressed/selected washes, press scale 0.97, focus ring, disabled) | `WindowToolbar.vue`, `ToggleControl.vue`, `ButtonControl.vue` |
| V3 | Files/Search switch → segmented pill with sliding thumb (transform only) | `ThreeWayToggle.vue` |
| V4 | Heading box + Insert menu → toolbar buttons opening Zettlr's popup menu below the button (checked row = current heading) | `SelectControl.vue`, `App.vue` |
| V5 | Popup menus (all context menus on Windows/Linux): raised popover, radius 10, inset rows radius 6, fade + 4px rise | `application-menu.css` |
| V6 | Tooltips with key caps ("Bold [Ctrl][B]"), 500ms delay then instant while moving between buttons, fade + rise | `use-toolbar-tooltip.ts` (new), all toolbar controls, `tokens.css` |
| V7 | Command confirmation: brief background tint on the clicked formatting button | `App.vue`, `WindowToolbar.vue` |
| V8 | Toolbar grouping as in the design (dividers instead of centring spacers); word count as one mono line | `App.vue`, `TextControl.vue` |
| V9 | Document tabs: 32px tabs in a 36px bar, raised active tab, modified dot that turns into × on hover, fade + rise on open | `DocumentTabs.vue` |
| V10 | File tree: 28px rounded rows, hover/selected washes, accent bar on the open file, rotating chevron, token filter field | `TreeItem.vue`, `FileManager.vue` |
| V11 | Sidebar: segmented tab list with sliding thumb (shared `TabBar`), ToC rows with mono outline numbers + accent bar | `TabBar.vue`, `MainSidebar.vue`, `ToCTab.vue` |
| V12 | Menubar, editor status bar (28px, tabular figures), default dark editor surface `#19191b` | `WindowMenubar.vue`, `statusbar/index.ts`, `editor.css`, `theme/editor.ts`, `MainEditor.vue` |
| V13 | Save notice: tokens, wording "Couldn't save note.md" / "Save as…", enter fade + rise, leave fade | `SaveErrorNotice.vue` |

Visual verification (CDP screenshots of the running app, compared with the v2.1 frames): `docs/screenshots/ui-v2.1/`.

Motion built: control hover/press, segmented thumb slide (toolbar + sidebar), menu enter, tooltip enter, tab enter, modified-dot ⇄ close morph, chevron rotation, accent-bar fade, notice enter/leave, command confirmation, focus ring. Not built (see README limitations): FLIP tab reorder, sidebar slide, staggered tree-children reveal (rows are re-created on every filter/refresh, so a mount animation would also fire there), Retry spinner → checkmark, dialog/toast motion (native OS dialogs and notifications).

## UI v2.2: one design language for every control in every window

Root cause: `common/vue/window/assets/generic.css` styled every `<input>`, `<select>`, `<textarea>` and `<button>` per platform (Windows: 2px dark borders, square corners, `rgb(90,90,90)` fill in dark mode; macOS: grey bevels; Linux: grey boxes), and ~30 components then added their own hard-coded greys on top.

| # | Change | Files |
|---|---|---|
| W1 | Shared control base for all windows, written with `:where()` (zero specificity) so components can refine it: secondary/primary buttons, text fields/selects/textareas (wash + focus ring), checkbox/radio/range accent, one focus ring, one disabled state; per-platform blocks removed | `generic.css` |
| W2 | Form elements rebuilt on tokens; native inputs of checkboxes, radios and switches are now only visually hidden (they were `display: none`, so not reachable by keyboard) | `TextControl`, `CheckboxControl`, `RadioControl`, `SwitchControl`, `SliderControl`, `ProgressControl` (+ labelled cancel button), `ShortcutCaptureControl`, `ButtonControl`, `ListControl`, `TokenList`, `SelectableList`, `AutocompleteText`, `FormBuilder` |
| W3 | Window frame: window background, title bar (was a solid accent band on Windows), window tab bar (preferences sections), dialog status bar, split-view divider (+ resize hover line), scrollbars (thin rounded thumb instead of Windows 10 arrows) | `WindowChrome.vue`, `WindowTitlebar.vue`, `WindowTabbar.vue`, `WindowStatusbar.vue`, `SplitView.vue`, `geometry.css` |
| W4 | Popovers (stats, export, tags, Pomodoro, tasks, tables): raised surface, radius 10, fade + rise; primary actions marked (Export, Insert, Start, Search, onboarding Next/Finish) | `PopoverWrapper.vue`, `PopoverExport.vue`, `PopoverPandoc.vue`, `PopoverPomodoro.vue`, `PopoverLRT.vue`, `PopoverTable.vue`, `PopoverTags.vue`, `GlobalSearch.vue`, `win-onboarding/App.vue` |
| W5 | Task cards ("Clear finished tasks" popover): neutral cards, status shown by the icon color only | `PopoverLRT.vue` |
| W6 | Global search pane, file list, file/folder property popovers, editor find panel and tooltips, toolbar search field, shortcut key caps, log viewer filters, tag manager, project properties, empty editor pane | `GlobalSearch.vue`, `FileItem.vue`, `FileList.vue`, `PopoverFileProps.vue`, `PopoverDirProps.vue`, `editor.css`, `SearchControl.vue`, `ShortcutDisplay.vue`, `win-log-viewer/App.vue`, `win-tag-manager/App.vue`, `win-project-properties/App.vue`, `EditorPane.vue` |

Left as is on purpose (content, not controls): editor syntax themes, chart colors in the statistics window, the theme-preview thumbnails, print preview, directory color swatches, admonition palette.

## Metrics so far

| Metric | Baseline | Now |
|---|---|---|
| Tests (Windows) | 410 passing, 12 failing | 500 passing, 0 failing |
| `vue-tsc` type errors | 0 | 0 |
| ESLint | 0 errors, 98 warnings | 0 errors, 98 warnings |
| Word "Home" top-10 actions visible in toolbar (undo, redo, style, bold, italic, bullets, numbering, link, image, table) | 3/10 (link, image, table) | 10/10 |
