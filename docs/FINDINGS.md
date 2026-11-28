# Findings log

Baseline: upstream `9515a50` (v4.11.0) on Windows 11, Node 26.13.0, Yarn 4.11.0.
Codebase: ~90.5k lines of TS/Vue in `source/`.

## Baseline quality metrics

| Check | Result | Evidence |
|---|---|---|
| `yarn test` (mocha) | 410 passing, **12 failing** (all Windows-only) | `baseline-tests.txt` |
| `yarn lint:types` (vue-tsc) | 0 errors | `baseline-lint-types.txt` |
| `yarn lint:code` (eslint) | 0 errors, 98 warnings | `baseline-lint-code.txt` |
| App launch (`yarn start --clean`) | boots, no runtime errors | `app-start.log` |

Severity: **High** = data loss or wrong data, **Medium** = visible malfunction, **Low** = cosmetic/log.

---

## R1 (High) — Failed save is reported as "saved"; edits can be lost silently

- File: `source/app/service-providers/documents/index.ts`, `saveFile()` (~line 1524).
- Cause: `doc.lastSavedVersion = doc.currentVersion` is set **before** the write
  (line 1555). If `fsal.writeTextFile` throws (read-only file, disk full, file locked by
  OneDrive/Dropbox/antivirus), the version is never rolled back.
- Effect: `isModified()` (line 1452) returns `false`, so:
  - (correction 2026-11-28: the tab *keeps* its "unsaved" marker, because the renderer tracks it separately; see `VERIFICATION.md`)
  - closing the tab (line 944) and quitting (`isClean()`, line 1469) do **not** ask to save,
  - the user's edits are discarded without any prompt.
- Side effects of the same early bookkeeping:
  - `_ignoreChanges.push(filePath)` (line 1575) is never removed on failure, so the next
    real external change to that file is ignored.
  - Word/char statistics are incremented even though nothing was written.
- With autosave on, every failed autosave opens a blocking modal `dialog.showErrorBox`
  (line 1589), roughly every keystroke pause.

## R2 (Medium) — Non-atomic writes can truncate notes

- File: `source/app/service-providers/fsal/index.ts:532`.
- `fs.writeFile` truncates the file and then writes. A crash, power loss or forced kill
  during the write leaves an empty or partial note.
- Standard fix: write to a temp file in the same directory, then `rename` over the original.
- Caveat: the rename changes file-watcher events (chokidar may report unlink/add rather
  than change), which interacts with `_ignoreChanges`. Needs care; candidate, not committed.

## R3 (Medium) — Path "containment" checks use plain `startsWith`

Testing whether a path is inside a folder with `child.startsWith(parent)` is wrong:
`/notes-old/a.md`.startsWith(`/notes`) is `true`. Affected sites:

| Site | User-visible effect |
|---|---|
| `documents/index.ts:874` | With workspace `/notes` open, opening `/notes-old/x.md` is treated as "inside a workspace", so it is never added as a root and does not show up in the sidebar or survive a restart. |
| `pinia/workspace-store.ts:121,130` | File-system events for `/work-2/...` get attributed to workspace `/work`. |
| `pinia/workspace-store.ts:124` | `arr.splice(arr.indexOf(path), 1)` with `indexOf === -1` removes the **last** element, so a delete event can drop an unrelated file from a workspace's list. |
| `config/index.ts:352-355` | Open files under `/notes-old` are dropped when `/notes` is a workspace. Also `splice` inside `for…of` over the same array skips the next element. |
| `documents/index.ts:1039` | `getOpenFilesForWorkspace('/notes')` also returns files from `/notes-old`. |
| `pinia/document-tree-store.ts:142` | Uncollapses directories of the wrong workspace. |
| `win-main/file-manager/FileTree.vue:268` | Collapsing `/notes` drops the contents of `/notes-old` from the flattened list used for arrow-key navigation. The tree itself still renders them (corrected 2026-11-28, see `VERIFICATION.md`). |
| `app/service-providers/commands/request-move.ts:52` | Moving `/notes` into `/notes-old` is refused with "You cannot move a directory into one of its subdirectories." |
| `win-project-properties/App.vue:253` | Project file list for `/notes` includes files from `/notes-old`. |

- No shared helper exists. One `isPathInside(child, parent)` utility (separator-aware,
  case-insensitive on Windows) fixes the whole class and is easy to unit-test.

## R4 (High on Windows) — Citation attachment paths broken on Windows

- Files: `citeproc/util/extract-bibtex-attachments.ts`, `extract-biblatex-attachments.ts`.
- Cause: JabRef `file` field `description:path:type` is parsed with `split(':')[1]`, which
  cuts at the first colon. Windows drive letters (`C:`) and JabRef's escaped colons (`C\:`)
  both contain colons.
- Reproduced:
  - Zotero `C:\Users\me\Zotero\paper.pdf` becomes `\Users\me\Zotero\paper.pdf`.
  - JabRef `:C\:/Users/me/paper.pdf:PDF` becomes `\base\C\`.
- Same parsing logic duplicated in both files.

## R5 (Medium) — `makeValidUri` adds an extra slash on Windows

- `source/common/util/make-valid-uri.ts:181` always prepends `/` on `win32`, even when
  the path already starts with `/`, producing `safe-file:////…` (which the main process
  treats as a network share, see issue #5495). Causes 10 of the 12 failing tests.

## R6 (Low) — Wrong log message

- `citeproc/util/database-loader.ts:175` logs `record.bibtexAttachments.length` on a plain
  object: always "undefined attachments found". Line 214 does it correctly.

## R7 (Low) — Tests assume POSIX paths

- `test/database-loader.spec.ts`, `test/make-valid-uri.spec.ts` hard-code `/` separators.

---

## P1 (Medium) — Related-files sidebar is quadratic and racy

- File: `source/win-main/sidebar/RelatedFilesTab.vue:129-240` (relates to issue #6018).
- Every backlink and every file sharing a tag does `unreactiveList.find(...)`: O(n²) for
  popular tags. The tag-only sort recomputes the IDF sum inside the comparator.
- Runs on every active-file change, even when the tab is hidden (tabs use `v-show`).
- Async recompute has no cancellation: switching files quickly lets an older result
  overwrite the newer one.
- Fix: extract a pure `computeRelatedFiles()` function using a `Map`, precompute scores,
  guard against stale results. Pure function = unit-testable and benchmarkable.

---

## U1 (Medium) — Unsaved-changes dialog uses "Yes / No / Cancel"

- File: `source/app/service-providers/windows/dialog/ask-save-changes.ts:33`.
- The question "Do you want to save them first?" is answered with "Yes / No / Cancel".
  Apple HIG and Microsoft guidelines require verb labels ("Save / Don't Save / Cancel")
  because "No" next to a data-loss action is easy to misread.
- The dialog is also always parented to the *first* main window (`windows/index.ts:1020`),
  not the window that owns the tab.

## U2 (Medium) — Save errors are modal, repeated and not actionable

- See R1: autosave failure opens a blocking modal each time, the message shows the raw
  Node error (`EPERM: operation not permitted, open 'C:\...'`), and afterwards the UI
  claims the file is saved. The user gets no persistent indication or retry.

## U3 (Low) — File tree forgets expanded folders on restart (issue #6265)

- `uncollapsedDirectories` lives only in the renderer's window-state store.

## U4 (Low) — Toolbar overflow arrows have no accessible name

- `source/common/vue/window/WindowToolbar.vue:12,87`: icon-only `<button>` without
  `aria-label`/`title`. Most other toolbar controls are labelled.
