# Demo script: original vs. improved Zettlr

Length: about 10 minutes. Each scene runs first on the **original** (`9515a50`) and then on the **improved** build (`improvements`). Use the same sample files for both.

## Preparation (before recording)

```powershell
cd C:\Users\User\Documents\gvera\05-oss-improvement\upstream
yarn install                       # once; both versions share node_modules
```

Switching versions (the working tree must be clean):

```powershell
git checkout 9515a50 ; yarn start --clean      # ORIGINAL
git checkout improvements ; yarn start --clean # IMPROVED
```

`--clean` starts with a fresh profile, so both runs begin in the same state. In each run, open the two folders `demo\sample-workspace\notes` and `demo\sample-workspace\notes-old` as workspaces (File → Open Workspace…), and turn on autosave in Preferences → Editor.

Reset between runs. Remove the read-only flag and delete the copies made in the demo:

```powershell
attrib -r ..\demo\sample-workspace\notes\locked.md
Remove-Item ..\demo\sample-workspace\notes\*-copy.md -ErrorAction SilentlyContinue
```

Restore any text you typed into the sample notes, or clear it with Ctrl+Z before closing.

---

## Scene 0: Tests and code (1 min, terminal)

```powershell
git checkout 9515a50 ; yarn test        # 410 passing, 12 failing
git checkout improvements ; yarn test   # 500 passing, 0 failing
git diff --stat 9515a50..improvements   # 97 files changed
```

Say: "The original suite already fails on Windows. Ten failures come from a URI bug (R5) and two from POSIX-only test paths. After the fixes it is green, and 90 new tests cover the new code."

## Scene 1: Failed save marked as saved (R1 / T1 / U2), the main fix

1. Open `notes/locked.md`.
2. In a terminal, make it read-only: `attrib +r ..\demo\sample-workspace\notes\locked.md`
3. Type a sentence in the note and wait for autosave.

| | Original | Improved |
|---|---|---|
| On autosave | Blocking modal `EPERM: operation not permitted, open 'C:\…'`. It appears again after every pause in typing. | One inline notice above the editor: *Couldn't save locked.md*, with a plain-language reason, **Retry**, **Save as…** and **Details**. One OS notification. Typing is never blocked. |
| Close the tab | The tab still shows the "modified" dot, but closing it does **not ask**. The text is lost (check the file on disk). | Asks *Save changes / Discard changes / Cancel*. |

4. Improved only: click **Save as…** and save as `locked-copy.md`. The notice disappears and the new file opens.
5. Improved only: run `attrib -r …\locked.md`, go back to the original tab and click **Retry**. The save succeeds.

Say: "The root cause was one line. The main process marked the version saved *before* the write and never rolled it back. The tab still looks modified, but the close check asks the main process, which thinks everything is saved. The UX part replaces a modal loop with a notice that explains the problem and offers a way out."

## Scene 2: Unsaved-changes dialog labels (U1)

Edit `welcome.md` with autosave off, then close the tab.

- Original: "Do you want to save them first?" with **Yes / No / Cancel**.
- Improved: **Save changes / Discard changes / Cancel**.

Say: "'No' next to a destructive action is a classic misclick. Verb labels say what will happen (Apple HIG and Microsoft guidelines)."

## Scene 3: Formatting toolbar for non-Markdown users (U3, V-series)

Open `welcome.md`.

| Try | Original | Improved |
|---|---|---|
| Make a heading | Not in toolbar. You must type `#`. | Heading menu. It shows "Heading 1" / "Heading 2" as the cursor moves between lines. |
| Bullet / numbered list | Right-click → Insert only | Toolbar buttons |
| Undo / Redo | Ctrl+Z only | Toolbar buttons |
| Hover a button | Tooltip text only | Tooltip with key caps, e.g. "Bold [Ctrl][B]" |
| Click Bold | No feedback if nothing is selected | Brief tint confirms the command |

Then show Preferences → Appearance → *Toolbar buttons*. It has options to hide Undo/Redo, the formatting controls or the Insert menu (for minimalists).

Say: "Of the 10 most used Word Home actions, the original toolbar shows 3. The improved one shows all 10, and they still insert plain Markdown."

## Scene 4: Footnote on an empty note (T10)

Open `notes/empty.md` and click the footnote button.

- Original: nothing happens. The dev console shows `RangeError: Invalid line number 0 in 1-line document`.
- Improved: a footnote is inserted.

## Scene 5: Save As and Reopen closed tab (U4, U5)

1. Press `Ctrl+Shift+S` in `welcome.md`.
   - Original: nothing. There is no Save As in the File menu.
   - Improved: save dialog. The copy opens in a tab.
2. Close a tab, then press `Ctrl+Shift+R` (or Window → Reopen closed tab, or right-click a tab).
   - Original: no such command.
   - Improved: the tab comes back. Repeat to go further back in history.

## Scene 6: Similar folder names (R3 / T2)

Both workspaces are open: `notes` and `notes-old`.

1. In the file tree, drag the folder `notes` onto `notes-old`.
   - Original: refused with "You cannot move a directory into one of its subdirectories." The check `'…/notes-old'.startsWith('…/notes')` is true.
   - Improved: the move is allowed and `notes-old/notes/` is created. Move it back afterwards, or reset the sample folder.

Say: "Ten call sites had this bug. A single tested helper, `isPathInside`, fixed all of them (22 unit tests)."

## Scene 7: Visual consistency and accessibility (V/W series), 1 min

- Toggle light/dark. Show Preferences, the export popover and the Pomodoro popover. In the original, Windows dark mode shows grey bevelled buttons and square 2px fields. In the improved build, one control style is used across all windows.
- Press Tab through Preferences. In the original, checkboxes and switches are skipped (`display:none`). In the improved build they get a focus ring and can be toggled with Space.
- Show the toolbar scroll arrows when the window is narrow. In the improved build they have accessible names. (The Pomodoro and background-tasks buttons are still unnamed in both builds.)

Every scene above was run on both builds with scripts on 2026-11-28. The observed results are in `docs/VERIFICATION.md`.

Reference screenshots of the improved UI: `docs/screenshots/ui-v2.1/`.

## Citation paths (R4 / T5), optional, terminal

This is shown through tests because it needs a Zotero/JabRef library:

```powershell
yarn test --grep "parse-file-field"
```

Examples: `C:\Users\me\Zotero\paper.pdf` was parsed as `\Users\me\Zotero\paper.pdf`, and `:C\:/Users/me/paper.pdf:PDF` as `\base\C\`. Both now parse correctly.

## Closing slide (30 s)

| Metric | Before | After |
|---|---|---|
| Tests (Windows) | 410 pass / 12 fail | 500 pass / 0 fail |
| Data-loss path on failed save | yes | no |
| Modals per failed autosave | 1 each time | 0 |
| Word top-10 actions in toolbar | 3/10 | 10/10 |
| Save As, Reopen tab | missing | present |
| Type errors / ESLint errors | 0 / 0 | 0 / 0 |
