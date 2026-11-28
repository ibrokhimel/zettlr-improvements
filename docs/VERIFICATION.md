# Before/after verification in the running app

Date: 2026-11-28. Windows 11, Node 26.13.0. Both builds were started with `yarn start --clean --remote-debugging-port=9222 --inspect=9229` on a fresh test profile, and both used a copy of `demo/sample-workspace/`.

**Method.** The app was driven over the Chrome DevTools Protocol. Clicks and typing were sent as real input events to the renderer (port 9222). The Electron main process was inspected over port 9229, where `dialog.showMessageBox`, `showErrorBox`, `showSaveDialog` and `Notification.show` were replaced with recorders. Each native dialog was therefore logged with its exact title, text and buttons, and answered by script (Cancel unless stated otherwise). The scripts are in `demo/automation/`: `cdp.mjs` is the client, `hook.js` the dialog recorder, `lib.js`/`errs.js` the page helpers, and `kb.js` the keyboard-reachability probe.

| Original | Improved |
|---|---|
| `9515a50` (upstream v4.11.0) | `improvements` @ `6e3b818` |

## Results

| # | Scenario | Original (observed) | Improved (observed) |
|---|---|---|---|
| 1a | Autosave (delayed) to a read-only file, two edits | 2 × `errorBox` "Could not save file": `Could not save file locked.md: EPERM: operation not permitted, open '…\locked.md'`. One blocking modal per autosave. | 0 modals. 1 notification ("Could not save locked.md"). Inline notice: "Couldn't save locked.md … Zettlr is not allowed to write to this file. It may be read-only, or locked by a sync app or antivirus software." with Retry / Save as… / Details. |
| 1b | Close that tab | Tab closes **with no prompt**. The file on disk is unchanged, so both edits are **lost**. | `messageBox` "Unsaved changes": buttons **Save changes / Discard changes / Cancel**. Cancel keeps the tab. |
| 1c | Notice → Save as… | n/a | Save dialog pre-filled with the original path. The copy is written with both edits, and the tab switches to the copy and is no longer modified. |
| 1d | Notice → Retry after `attrib -r` | n/a | Write succeeds, the notice disappears, and the tab is no longer modified. |
| 2 | Close a modified tab (autosave off) | Buttons **Yes / No / Cancel** | **Save changes / Discard changes / Cancel** |
| 3 | Toolbar controls | 10 app buttons + Pandoc Div/Span, comment, link, image, task list, table, footnote. No undo, heading, bold, italic or list buttons. | Adds Undo, Redo, Heading style, Bold, Italic, Bulleted list, Numbered list and an Insert menu. |
| 3b | Heading menu follows cursor | n/a | Cursor on `# Welcome` gives "Heading style: Heading 1", on `## Second level` gives "Heading 2", on body text gives "Paragraph". |
| 3c | Bulleted list, then Undo | n/a | Line becomes `* Some text…`. Undo restores it. |
| 3d | Hover Bold | n/a | Tooltip "Bold Ctrl B" with key caps |
| 4 | Insert footnote in an empty note | Nothing inserted. Unhandled rejection `Invalid line number 0 in 1-line document`. | Footnote `[^1]` and its definition inserted. No errors. |
| 5a | File menu "Save As…" / Ctrl+Shift+S | No such menu item. No Ctrl+Shift+S accelerator. | "Save As…" with Ctrl+Shift+S. Copy written and opened. |
| 5b | "Reopen closed tab" | No such menu item | "Reopen closed tab" with Ctrl+Shift+R. Two closed tabs come back in reverse order (last closed first). |
| 6 | Move folder `notes` into `notes-old` (`request-move`) | Refused: "Cannot move directory: You cannot move a directory into one of its subdirectories." | Allowed. `notes-old/notes/` created. |
| 7 | Preferences: checkbox/radio inputs reachable by keyboard | 0 of 6 (`display: none`) | 6 of 6 (`display: block`, visually hidden) |

Screenshots: `docs/screenshots/before-after/` (`scene1-*`, `scene3-*`, `scene7-*`).

## Corrections to earlier notes found by this run

- **R1 tab marker.** `FINDINGS.md` said the tab loses its "unsaved" marker after a failed save. In the original the marker **stays**, because the renderer keeps it. The data-loss path is still confirmed: the main process thinks the file is clean, so closing the tab does not prompt and the edits are lost (1b).
- **Folder collapse (R3, `FileTree.vue:268`).** Collapsing `notes` does **not** visibly hide `notes-old`'s files in the original. The faulty `startsWith` only feeds the flattened list used for arrow-key navigation, which this run did not exercise. Removed from the demo script.
- **Unlabelled toolbar buttons.** The Pomodoro (`#toolbar-pomodoro`) and background-tasks (`#toolbar-long-running-tasks`) buttons have no accessible name in **both** builds. U6 only fixed the overflow scroll arrows.

## Not covered by this run

- Citation attachment paths (R4/T5). These are covered by unit tests only (`parse-file-field.spec.ts`).
- macOS menus (`menu.darwin.ts`).
- Real OS rendering of the native dialogs. The recorder replaces them, so the run checks their content but not how they look.
