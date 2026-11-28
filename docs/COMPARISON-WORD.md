# Zettlr vs Microsoft Word — feature and UI comparison

Inventory taken from the Zettlr source at `9515a50` (toolbar: `source/win-main/App.vue`;
menus: `source/app/service-providers/menu/menu.win32.ts`; floating formatting toolbar:
`source/common/modules/markdown-editor/tooltips/formatting-toolbar.ts`; context menu:
`plugins/default-context-menu.ts`; export profiles: `static/defaults/`).

Important framing: Zettlr is a **Markdown** editor for academic/long-form writing (plain-text
files + Pandoc), not a WYSIWYG word processor. Some Word features are absent by design
(fonts, colours, page layout live in the export step). Grades judge each area against what a
user coming from Word would expect, noting where the gap is a deliberate trade-off.

Scale: A = matches or beats Word · B = good, minor gaps · C = usable, noticeable gaps ·
D = weak · F = missing.

## 1. Main toolbar

| Word (Home ribbon) | Zettlr main toolbar | Grade |
|---|---|---|
| Undo / Redo (Quick Access) | Not in toolbar (menu + Ctrl+Z only) | D |
| Font, size, colour | None — by design (Markdown) | n/a |
| Bold / Italic / Underline / Strike | Not in main toolbar; only in floating selection toolbar | C |
| Bullets / Numbering | **Not in toolbar**; only right-click → Insert | D |
| Heading styles gallery | **None** — user must type `#`, `##` | D |
| Find / Replace | Global search button; in-file search via Ctrl+F only | B |
| Insert link / image / table / footnote / comment | Yes, all present | A |
| Insert task list, Pandoc Div/Span | Yes (Word has no equivalent) | — |
| Labels | Icon-only buttons with tooltips; no text labels | C |

Observation: the toolbar favours power-user Markdown actions ("Insert Pandoc Div or Span")
over the most common writing actions (headings, lists, bold, undo). A Word user has no
visible way to make a heading or bullet list.

## 2. Selection / floating toolbar (Word "Mini toolbar")

Zettlr shows Bold, Italics, Underline, Highlight, Strikethrough, Link, Image, Comment, Code
on text selection. Comparable to Word's mini toolbar; lacks headings and lists. **Grade: B**

## 3. Context menu

Cut/Copy/Paste, Paste without style, Copy as HTML, spelling suggestions, Add to dictionary,
Insert (lists, blockquote, table, task list), Transform (sentence/title case, quote styles,
strip duplicate spaces, "zap gremlins"). Text transforms exceed Word's. **Grade: A-**

## 4. File handling

| Word | Zettlr | Grade |
|---|---|---|
| New / Open / Save / Print | Yes | A |
| **Save As / Save a copy** | **Missing** (no menu item or command) | F |
| Recent files | Yes | A |
| AutoSave + AutoRecover | Autosave yes; no crash recovery; non-atomic writes (see R2) | C |
| Version history | Missing | F |
| Reopen closed tab | Missing (issue #5741) | F |
| Save-failure handling | Before: modal spam + edits silently marked saved (R1). After our fix: inline notice + retry | D → B |
| Unsaved-changes prompt | Before: "Yes/No/Cancel". After: "Save changes/Discard changes/Cancel" | C → A |
| Workspaces / file tree / tabs / split panes | Yes (Word has none) | A |

## 5. Writing aids

| Word | Zettlr | Grade |
|---|---|---|
| Spell check | Hunspell dictionaries | A |
| Grammar check (Editor) | LanguageTool integration (optional) | B |
| Word count | Status bar + writing statistics window + targets + Pomodoro | A |
| Readability | Readability mode renderer | B |
| Autocorrect | Autocorrect + Magic Quotes + snippets | A |
| Read aloud / Dictation | Missing | F |
| AI assistant (Copilot) | Missing | F |

## 6. Academic / structure

| Word | Zettlr | Grade |
|---|---|---|
| Citations & bibliography | CSL + Zotero/JabRef libraries, citation autocomplete, live references panel | A+ (beats Word) |
| Footnotes | Yes, with hover preview and gutter | A |
| Table of contents | Live ToC sidebar; generated TOC on export | A |
| Equations | LaTeX math rendering | B (no visual editor) |
| Diagrams / SmartArt | Mermaid diagrams (code) | B |
| Tables | Table editor + "Insert table" | B |
| Cross-links between documents | Wiki-links, backlinks, related files, tags, Zettelkasten IDs | A+ (Word has none) |

## 7. Review & collaboration

| Word | Zettlr | Grade |
|---|---|---|
| Track changes | Missing | F |
| Threaded comments | Only inline Markdown comments, no threads/authors/resolve | D |
| Real-time co-authoring / share | Missing | F |
| Compare documents | Missing | F |

## 8. Layout & output

| Word | Zettlr | Grade |
|---|---|---|
| WYSIWYG page view, margins, headers/footers, page numbers | Missing in editor — configured through Pandoc export profiles | D (by design) |
| Export formats | DOCX, ODT, PDF (LaTeX/XeLaTeX), HTML, RTF, LaTeX, Reveal.js slides, plain text; imports DOCX/ODT/HTML/LaTeX/Org/… | A |
| Print preview | Print window (HTML) | C |
| Templates | Pandoc defaults + snippets; no template gallery | C |

## 9. UI quality & accessibility

| Aspect | Zettlr | Grade |
|---|---|---|
| Visual consistency | Clean, consistent, light/dark themes, multiple editor themes | B+ |
| Discoverability for non-Markdown users | Low: icon-only toolbar, no heading/list buttons, Markdown syntax required | D |
| Keyboard support | Extensive shortcuts (formatting, lists, navigation), Vim/Emacs modes | A |
| Screen-reader labelling | Most toolbar buttons labelled; overflow arrows unlabelled (U4); editor region labelled | B- |
| Error messages | Raw Node errors in modal boxes (before fix) | D → B |
| Onboarding | First-run onboarding window + tutorial | B |

## Overall

| Area | Grade |
|---|---|
| Toolbar / discoverability | **D+** |
| File handling & safety | **C-** before fixes, **C+** after (Save As, version history, reopen tab still missing) |
| Writing aids | **B+** |
| Academic writing (citations, footnotes, linking) | **A** — Zettlr's core strength, beats Word |
| Review & collaboration | **F** |
| Layout & output | **B** (strong export, no page view) |
| UI quality & accessibility | **B-** |

**Verdict:** Zettlr beats Word for research writing (citations, linking, plain-text
portability, export), but falls clearly behind on discoverability, file-safety basics
(Save As, version history, reopen tab) and review/collaboration. The cheapest UX wins
relative to Word are in the toolbar and file-safety areas.

## Gaps that fit this assignment (small, contained changes)

1. **Add Undo/Redo + Heading + List buttons to the toolbar** — commands already exist
   (`Mod-z`, list commands in the context menu); purely wiring + icons.
2. **"Save As…"** in File menu — FSAL write + open new path; also pairs with the save-failure
   notice ("couldn't save → save elsewhere").
3. **Reopen closed tab (Ctrl+Shift+T)** — small stack in the tab manager.
4. **Label the toolbar overflow arrows** (U4).
