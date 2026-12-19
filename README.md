# rustyfiles-lite

**A file manager for Windows 10 only — built to run smoothly on a machine with less than 2 GB of RAM.**

A cut-down build of [gelenmedya/rustyfiles](https://github.com/gelenmedya/rustyfiles): tabs, dual panes,
sidebar with pinned folders, preview pane, DirectLook on `Space`, Recycle Bin, command palette, instant
search — with everything that needed a second process or a 300 MB working set removed (macOS, the Dock,
the desktop shell, the video decoder, HyperSearch).

> هذا البناء مخصص لأنظمة ويندوز 10 فقط، ويعمل بسلاسة على أقل من 2 جيجابايت من الرام.

---

## 1. Download and run it

| File | What it is |
|---|---|
| **`rustyfiles-lite.hta`** (91 KB) | **The program.** Double-click it on Windows 10. No installer, no runtime, no admin password. |
| `dist/index.html` | The same interface, running in a browser — a preview you can click around in. |

`.hta` is a Windows HTML Application: `mshta.exe` (built into every Windows 10 since 1809) hosts it, and it
talks to your real disks through the Windows Shell. Save it anywhere — Downloads, a USB stick, `D:\tools` —
and double-click.

Windows may show *"This file came from another computer"* the first time (it came from GitHub). Click
**More info → Run anyway**. Nothing is installed; nothing is written outside the folders you touch.

**What it really does:** browses your drives, opens folders and archives like folders, sorts and filters,
multi-selects, creates/renames/deletes (delete goes to the real Recycle Bin), copies and moves with undo,
previews images and text, and shows its **own live working set from WMI in the title bar** — so the
"under 2 GB" claim is a measurement, not a slogan.

## 2. Build it from source

```bash
# regenerate the program from its parts
cat native/src/page.html native/src/app.js native/src/ops.js native/src/tail.html > public/rustyfiles-lite.hta
node --check native/src/app.js && node --check native/src/ops.js

# the browser preview
npm install
npm run dev
npm run build     # → dist/index.html + dist/rustyfiles-lite.hta
```

| Part | Holds |
|---|---|
| `native/src/page.html` | Window frame, markup, all CSS (light + dark, IE11-safe: no grid, no `gap`, no CSS variables) |
| `native/src/app.js` | Model, Shell/FSO enumeration, sorting, filtering, navigation, rendering, WMI memory meter |
| `native/src/ops.js` | Clipboard, undo, create/rename/delete, menus, dialogs, DirectLook, palette, keyboard |
| `native/src/tail.html` | Startup + the error screen you see if Windows refuses to start it |

Script is plain ES5 JScript on purpose: no `let`, no arrows, no template literals — the Windows 10
`mshta` engine has to run it.

## 3. Publish it to GitHub

```bash
git init
git add -A
git commit -m "rustyfiles-lite 0.3.0 — Windows 10 build, <2 GB RAM, single .hta file"

# with the GitHub CLI (https://cli.github.com)
gh repo create gelenmedya/rustyfiles-lite --public --source=. --push
```

Without the CLI: create an empty repository named `rustyfiles-lite` on GitHub, then

```bash
git remote add origin https://github.com/gelenmedya/rustyfiles-lite.git
git branch -M main
git push -u origin main
```

Tag the release:

```bash
git tag -a v0.3.0 -m "Windows 10 x64, 91 KB single file, 2 GB RAM ceiling"
git push origin v0.3.0
```

## Requirements

| | |
|---|---|
| OS | Windows 10, version 1809 or newer, x64 — and nothing else |
| RAM | 512 MB free to run; 2 GB ceiling shown live in the title bar |
| Disk | 91 KB |
| Runtime | none — no Electron, no WebView2, no .NET |
| License | MIT |

## Credits

Original project: [gelenmedya/rustyfiles](https://github.com/gelenmedya/rustyfiles) (MIT).
This build keeps its feature set and its measurements; the Windows 10 constraint and the 2 GB ceiling
are what was added here.
