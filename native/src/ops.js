/* =====================================================================
   rustyfiles-lite for Windows 10 \u2014 actions, menus, dialogs, shortcuts
   ===================================================================== */

function jsStr(s) { return String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'"); }

/* ------------------------------ toast ------------------------------ */

function toast(msg, label, fn) {
  var box = $("toasts");
  if (!box) return;
  var d = document.createElement("div");
  d.className = "toast";
  d.innerHTML = "<div>" + esc(msg) + "</div>";
  if (label) {
    var b = document.createElement("button");
    b.innerHTML = esc(label);
    b.onclick = function () { if (fn) fn(); if (d.parentNode) d.parentNode.removeChild(d); };
    d.appendChild(b);
  }
  box.appendChild(d);
  window.setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, label ? 9000 : 5200);
}

/* ------------------------------ undo ------------------------------ */

function pushUndo(label, fn) {
  state.undo.push({ label: label, fn: fn });
  if (state.undo.length > 20) state.undo.shift();
}

function undo() {
  if (!state.undo.length) { toast("Nothing to undo."); return; }
  var u = state.undo.pop();
  try { u.fn(); } catch (e) { toast("Undo failed: " + e.message); }
  reload();
  toast("Undid: " + u.label);
}

function reload() {
  loadPane(0);
  if (state.dual && state.panes.length > 1) loadPane(1);
  renderAll();
}

function refresh() { reload(); toast("Folder refreshed."); }

/* ------------------------------ commands ------------------------------ */

function cmd(c) {
  if (c === "cut") clipIt("cut");
  else if (c === "copy") clipIt("copy");
  else if (c === "paste") paste();
  else if (c === "rename") startRename();
  else if (c === "delete") del();
  else if (c === "props") dlgProps();
  else if (c === "undo") undo();
  else if (c === "palette") openPalette();
  else if (c.indexOf("view:") === 0) setView(c.substring(5));
  else if (c.indexOf("toggle:") === 0) toggle(c.substring(7));
}

function setView(v) { state.view = v; renderAll(); }

function toggle(w) {
  if (w === "preview") state.preview = !state.preview;
  else if (w === "hidden") { state.hidden = !state.hidden; reload(); return; }
  else if (w === "dual") {
    state.dual = !state.dual;
    if (state.dual && state.panes.length < 2) {
      state.panes.push(newPane(pane().path));
      loadPane(state.panes.length - 1);
    }
  } else if (w === "nav") state.nav = !state.nav;
  else if (w === "theme") state.theme = state.theme === "dark" ? "light" : "dark";
  applyBody();
  renderAll();
}

function sortBy(key) {
  var p = pane();
  if (p.sort.key === key) p.sort.dir = p.sort.dir === "asc" ? "desc" : "asc";
  else { p.sort.key = key; p.sort.dir = "asc"; }
  applyFilter(state.active);
  renderList(state.active);
  renderButtons();
}

function toggleSortDir() {
  var p = pane();
  p.sort.dir = p.sort.dir === "asc" ? "desc" : "asc";
  applyFilter(state.active);
  renderList(state.active);
  renderButtons();
}

/* ------------------------------ clipboard ------------------------------ */

function clipIt(mode) {
  var p = pane();
  if (!p.sel.length) { toast("Select one or more items first."); return; }
  if (p.path === BIN && mode === "cut") { toast("You can't cut items out of the Recycle Bin."); return; }
  state.clip = { mode: mode, paths: p.sel.slice(0), from: p.path };
  toast(p.sel.length + " item" + (p.sel.length > 1 ? "s" : "") + " " + (mode === "cut" ? "cut" : "copied") + " to the clipboard.");
  renderList(state.active);
}

function paste() {
  if (!state.clip) { toast("The clipboard is empty \u2014 copy or cut something first."); return; }
  var p = pane();
  if (p.path.charAt(0) === "#") { toast("You can't paste items into this location."); return; }
  if (state.clip.mode === "cut" && state.clip.from === p.path) { toast("You can't paste into the same folder."); return; }
  var target = p.path, i, ok = 0, bad = 0;
  var moved = [];
  for (i = 0; i < state.clip.paths.length; i++) {
    var src = state.clip.paths[i];
    var isFile = false, isDir = false;
    try { isFile = FS.FileExists(src); isDir = FS.FolderExists(src); } catch (e) {}
    if (!isFile && !isDir) { bad++; continue; }
    try {
      if (state.clip.mode === "copy") {
        if (isFile) FS.CopyFile(src, target + "\\", false); else FS.CopyFolder(src, target + "\\", false);
      } else {
        if (isFile) FS.MoveFile(src, target + "\\"); else FS.MoveFolder(src, target + "\\");
        moved.push({ name: FS.GetFileName(src), from: state.clip.from });
      }
      ok++;
    } catch (e2) { bad++; }
  }
  if (ok) {
    if (state.clip.mode === "copy" && state.clip.from !== target) {
      var copied = state.clip.paths.slice(0);
      pushUndo("Paste", function () {
        for (var i2 = 0; i2 < copied.length; i2++) {
          var dst = FS.BuildPath(target, FS.GetFileName(copied[i2]));
          try { if (FS.FileExists(dst)) FS.DeleteFile(dst, true); else if (FS.FolderExists(dst)) FS.DeleteFolder(dst, true); } catch (e) {}
        }
      });
    } else if (state.clip.mode === "cut") {
      pushUndo("Move", function () {
        for (var i3 = 0; i3 < moved.length; i3++) {
          var from = FS.BuildPath(target, moved[i3].name);
          try { if (FS.FileExists(from)) FS.MoveFile(from, moved[i3].from + "\\"); else if (FS.FolderExists(from)) FS.MoveFolder(from, moved[i3].from + "\\"); } catch (e) {}
        }
      });
    }
  }
  if (state.clip.mode === "cut") state.clip = null;
  reload();
  toast(ok + " item" + (ok === 1 ? "" : "s") + " " + (state.clip && state.clip.mode === "copy" ? "copied" : "moved") +
    " to " + FS.GetFileName(target) + (bad ? " \u2014 " + bad + " failed (name already exists?)" : ""),
    "Undo", function () { undo(); });
}

/* ------------------------------ create / rename / delete ------------------------------ */

function uniquePath(folder, base) {
  var p = FS.BuildPath(folder, base);
  if (!FS.FileExists(p) && !FS.FolderExists(p)) return p;
  var dot = base.lastIndexOf(".");
  var stem = dot > 0 ? base.substring(0, dot) : base;
  var ext = dot > 0 ? base.substring(dot) : "";
  var n = 2, c;
  do {
    c = FS.BuildPath(folder, stem + " (" + n + ")" + ext);
    n++;
  } while (FS.FileExists(c) || FS.FolderExists(c));
  return c;
}

function newFolder() {
  var p = pane();
  if (p.path.charAt(0) === "#") { toast("You can't create new items in the Recycle Bin."); return; }
  var path = uniquePath(p.path, "New folder");
  try { FS.CreateFolder(path); } catch (e) { toast("Cannot create folder: " + e.message); return; }
  pushUndo("New folder", function () { if (FS.FolderExists(path)) FS.DeleteFolder(path, true); });
  reload();
  startRenamePath(path);
}

function newFile(kind, base) {
  var p = pane();
  if (p.path.charAt(0) === "#") { toast("You can't create new items in the Recycle Bin."); return; }
  var path = uniquePath(p.path, base);
  try {
    var f = FS.CreateTextFile(path, true);
    f.WriteLine(kind === "bmp" ? "" : "rustyfiles-lite \u2014 new " + kind + " document.");
    f.Close();
  } catch (e) { toast("Cannot create file: " + e.message); return; }
  pushUndo("New " + kind + " file", function () { if (FS.FileExists(path)) FS.DeleteFile(path, true); });
  reload();
  startRenamePath(path);
}

function startRename() {
  var p = pane();
  if (p.sel.length !== 1) { toast("Select a single item to rename (F2)."); return; }
  startRenamePath(p.sel[0]);
}

function startRenamePath(path) {
  state.renaming = null; /* finish any pending rename before the DOM is rebuilt */
  var p = pane();
  var idx = -1, i;
  for (i = 0; i < p.items.length; i++) if (p.items[i].path === path) idx = i;
  if (idx < 0) return;
  p.sel = [path];
  renderList(state.active);
  var row = document.getElementById("row_" + state.active + "_" + idx);
  if (!row) return;
  var target = null;
  if (row.cells && row.cells.length) target = row.cells[0];
  else {
    var divs = row.getElementsByTagName("div");
    target = divs.length ? divs[0] : row;
  }
  var oldName = path.charAt(0) === "#" ? path : FS.GetFileName(path);
  state.renaming = path;
  target.innerHTML = '<input class="ren" id="reninput" />';
  var inp = $("reninput");
  if (!inp) { state.renaming = null; return; }
  inp.value = oldName;
  inp.focus();
  try {
    var dot = oldName.lastIndexOf(".");
    if (inp.setSelectionRange) inp.setSelectionRange(0, dot > 0 ? dot : oldName.length);
    else inp.select();
  } catch (e) {}
  inp.onkeydown = function (ev) {
    ev = ev || window.event;
    var k = ev.keyCode;
    if (k === 13) { commitRename(); if (ev.preventDefault) ev.preventDefault(); ev.returnValue = false; }
    else if (k === 27) { cancelRename(); if (ev.preventDefault) ev.preventDefault(); ev.returnValue = false; }
    if (ev.cancelBubble !== undefined) ev.cancelBubble = true;
    return true;
  };
  inp.onblur = function () { if (state.renaming) commitRename(); };
}

function commitRename() {
  if (!state.renaming) return;
  var path = state.renaming;
  state.renaming = null;
  var inp = $("reninput");
  if (!inp) { reload(); return; }
  var newName = String(inp.value).replace(/[\\\/:*?"<>|]/g, "").replace(/^\s+|\s+$/g, "");
  while (newName.charAt(0) === ".") newName = newName.substring(1);
  var parent = null, oldName = "";
  try { parent = FS.GetParentFolderName(path); oldName = FS.GetFileName(path); } catch (e) {}
  if (!parent) { reload(); return; }
  if (!newName || newName === oldName) { reload(); return; }
  var newPath = FS.BuildPath(parent, newName);
  try {
    if (FS.FileExists(newPath) || FS.FolderExists(newPath)) {
      toast("\u201C" + newName + "\u201D already exists in this folder.");
      reload(); return;
    }
    if (FS.FileExists(path)) FS.MoveFile(path, newPath); else FS.MoveFolder(path, newPath);
  } catch (e2) {
    toast("Cannot rename: " + e2.message);
    reload(); return;
  }
  pushUndo("Rename", function () {
    try { if (FS.FileExists(newPath)) FS.MoveFile(newPath, path); else if (FS.FolderExists(newPath)) FS.MoveFolder(newPath, path); } catch (e) {}
  });
  reload();
  toast("Renamed to \u201C" + newName + "\u201D");
}

function cancelRename() { state.renaming = null; reload(); }

function del() {
  var p = pane();
  if (!p.sel.length) { toast("Select an item to delete."); return; }
  if (p.path === BIN) { toast("The Recycle Bin is read-only here \u2014 empty it from Windows instead."); return; }
  var bin = null;
  try { bin = SHELL.NameSpace(10); } catch (e) { bin = null; }
  if (!bin) { toast("The Recycle Bin is not available on this machine."); return; }
  var ok = 0, bad = 0, i;
  var names = p.sel.slice(0);
  for (i = 0; i < names.length; i++) {
    var full = names[i];
    var parent = null, nm = "";
    try { parent = FS.GetParentFolderName(full); nm = FS.GetFileName(full); } catch (e2) { bad++; continue; }
    var src = null;
    try {
      var pns = parent ? SHELL.NameSpace(parent) : null;
      if (pns) src = pns.ParseName(nm);
    } catch (e3) {}
    if (!src) { bad++; continue; }
    try { bin.MoveHere(src); ok++; } catch (e4) { bad++; }
  }
  state.clip = null;
  reload();
  if (ok) toast(ok + " item" + (ok === 1 ? "" : "s") + " moved to the Recycle Bin. Restore it there if you need it back.");
  if (bad) toast(bad + " item" + (bad === 1 ? "" : "s") + " could not be deleted \u2014 access denied.");
}

function searchHere() {
  var q = $("q").value;
  if (!q) {
    state.query = ""; state.searching = false; reload(); return;
  }
  state.query = q;
  var root = pane().path;
  if (root.charAt(0) === "#") { applyFilter(state.active); renderList(state.active); return; }
  var out = [], budget = { n: 0 }, t0 = new Date().getTime();
  walkFolder(root, q.toLowerCase(), out, budget, t0);
  var p = pane();
  p.all = out;
  p.items = sortItems(out.slice(0), p.sort);
  p.total = out.length;
  p.denied = false;
  state.searching = true;
  renderList(state.active);
  renderStatus();
  toast("Found " + out.length + " match" + (out.length === 1 ? "" : "es") + " under " + root +
    (budget.n >= 3000 || new Date().getTime() - t0 > 1400 ? " \u2014 search stopped at the time limit." : ""));
}

function walkFolder(dir, q, out, budget, t0) {
  if (out.length >= 200 || budget.n >= 3000 || new Date().getTime() - t0 > 1400) return;
  var f = null;
  try { f = FS.GetFolder(dir); } catch (e) { return; }
  var e2, files;
  try { files = new Enumerator(f.Files); } catch (e3) { files = null; }
  if (files) {
    for (; !files.atEnd(); files.moveNext()) {
      if (out.length >= 200 || budget.n >= 3000 || new Date().getTime() - t0 > 1400) return;
      budget.n++;
      var file = files.item();
      if (String(file.Name).toLowerCase().indexOf(q) >= 0) {
        var d = null;
        try { d = new Date(file.DateLastModified); if (isNaN(d.getTime())) d = null; } catch (e4) {}
        out.push({ name: String(file.Name), path: String(file.Path), folder: false, size: file.Size, date: d, type: "" });
      }
    }
  }
  var subs;
  try { subs = new Enumerator(f.SubFolders); } catch (e5) { subs = null; }
  if (subs) {
    for (; !subs.atEnd(); subs.moveNext()) {
      if (out.length >= 200 || budget.n >= 3000 || new Date().getTime() - t0 > 1400) return;
      budget.n++;
      var sub = subs.item();
      if (String(sub.Name).toLowerCase().indexOf(q) >= 0) {
        out.push({ name: String(sub.Name), path: String(sub.Path), folder: true, size: 0, date: null, type: "File folder" });
      }
      walkFolder(String(sub.Path), q, out, budget, t0);
    }
  }
}

/* ------------------------------ menus ------------------------------ */

function paintMenu(items, x, y) {
  menuActions = [];
  var h = "", i;
  for (i = 0; i < items.length; i++) {
    var it = items[i];
    if (it.sep) { h += '<div class="msep"></div>'; menuActions.push(null); continue; }
    menuActions.push(it.dis ? null : it.f);
    h += '<div class="mi"' + (it.dis ? "" : ' onclick="menuRun(' + i + ')"') + '>' + esc(it.t) +
      (it.chk ? '<span style="float:right;color:#0078d7">&#10003;</span>' : '') + '</div>';
  }
  var m = $("menu");
  m.innerHTML = h;
  m.style.display = "block";
  var w = m.offsetWidth, hh = m.offsetHeight;
  var cw = document.documentElement.clientWidth, ch = document.documentElement.clientHeight;
  if (x + w > cw - 6) x = cw - w - 6;
  if (y + hh > ch - 6) y = Math.max(4, y - hh);
  m.style.left = Math.max(4, x) + "px";
  m.style.top = y + "px";
}

function menuRun(i) {
  hideMenu();
  var f = menuActions[i];
  if (f) window.setTimeout(f, 0);
}

function hideMenu() { var m = $("menu"); if (m) m.style.display = "none"; }

function showMenu(kind, ev) {
  ev = ev || window.event;
  if (ev.preventDefault) ev.preventDefault();
  ev.returnValue = false;
  var items = [], i;
  if (kind === "new") {
    items = [
      { t: "Folder", f: newFolder },
      { t: "Text document", f: function () { newFile("txt", "New Text Document.txt"); } },
      { t: "Bitmap image", f: function () { newFile("bmp", "New Bitmap Image.bmp"); } },
      { t: "Shortcut", dis: true }
    ];
  } else if (kind === "sort") {
    var keys = [["name", "Name"], ["date", "Date modified"], ["type", "Type"], ["size", "Size"]];
    for (i = 0; i < keys.length; i++) {
      (function (k, label) {
        items.push({ t: label, chk: pane().sort.key === k, f: function () { sortBy(k); } });
      })(keys[i][0], keys[i][1]);
    }
    items.push({ sep: true });
    items.push({ t: pane().sort.dir === "asc" ? "Sort descending" : "Sort ascending", f: toggleSortDir });
  } else if (kind === "help") {
    items = [
      { t: "About rustyfiles-lite", f: dlgAbout },
      { t: "Keyboard shortcuts", f: dlgKeys },
      { t: "Open the GitHub repository", f: openGithub },
      { sep: true },
      { t: "Download this app again", f: function () { toast("rustyfiles-lite.hta is already on this PC \u2014 check your Downloads folder."); } }
    ];
  }
  paintMenu(items, ev.clientX, ev.clientY);
  return false;
}

function rowMenu(pi, i, ev) {
  ev = ev || window.event;
  if (ev.preventDefault) ev.preventDefault();
  if (ev.cancelBubble !== undefined) ev.cancelBubble = true;
  ev.returnValue = false;
  var changed = state.active !== pi;
  state.active = pi;
  if (changed) renderAll();
  var it = itemByIndex(pi, i);
  if (!it) return false;
  var p = state.panes[pi];
  if (p.sel.indexOf(it.path) < 0) { p.sel = [it.path]; p.anchor = it.path; renderList(pi); renderPreview(); renderStatus(); }
  var isBin = p.path === BIN;
  var items = [
    { t: it.folder && !isArchive(it.name) ? "Open" : "Open with Windows", f: function () { rowOpen(pi, i); } },
    { t: "Open with DirectLook (Space)", dis: it.folder && !isArchive(it.name), f: function () { lookOpenSel(); } },
    { t: "Open in new tab", dis: !(it.folder || isArchive(it.name)), f: function () { state.panes.push(newPane(it.path)); loadPane(state.panes.length - 1); state.active = state.panes.length - 1; renderAll(); } },
    { sep: true },
    { t: "Cut", dis: isBin, f: function () { clipIt("cut"); } },
    { t: "Copy", dis: isBin, f: function () { clipIt("copy"); } },
    { t: "Paste", dis: !state.clip, f: paste },
    { sep: true },
    { t: "Rename (F2)", dis: isBin, f: startRename },
    { t: isBin ? "Delete permanently" : "Delete", dis: isBin, f: del },
    { sep: true },
    { t: "Properties", f: dlgProps }
  ];
  paintMenu(items, ev.clientX, ev.clientY);
  return false;
}

function navMenu(path, ev) {
  ev = ev || window.event;
  if (ev.preventDefault) ev.preventDefault();
  if (ev.cancelBubble !== undefined) ev.cancelBubble = true;
  ev.returnValue = false;
  var items = [
    { t: "Open", f: function () { navigate(path, state.active); } },
    { t: "Open in new tab", f: function () { state.panes.push(newPane(path)); loadPane(state.panes.length - 1); state.active = state.panes.length - 1; renderAll(); } },
    { sep: true },
    { t: "Refresh", f: refresh },
    { t: "Properties", f: dlgProps }
  ];
  paintMenu(items, ev.clientX, ev.clientY);
  return false;
}

function bgMenu(pi, ev) {
  ev = ev || window.event;
  if (ev.preventDefault) ev.preventDefault();
  if (ev.cancelBubble !== undefined) ev.cancelBubble = true;
  ev.returnValue = false;
  if (state.active !== pi) { state.active = pi; renderAll(); }
  var items = [
    { t: "New folder", f: newFolder },
    { t: "New text document", f: function () { newFile("txt", "New Text Document.txt"); } },
    { sep: true },
    { t: "Paste", dis: !state.clip, f: paste },
    { t: "Select all", f: selectAll },
    { sep: true },
    { t: "Refresh", f: refresh },
    { t: pane().path === BIN ? "Empty Recycle Bin" : "Properties", f: pane().path === BIN ? emptyBin : dlgProps }
  ];
  paintMenu(items, ev.clientX, ev.clientY);
  return false;
}

function emptyBin() {
  var items = [];
  try {
    var ns = SHELL.NameSpace(10);
    var col = ns.Items();
    for (var i = 0; i < col.Count; i++) items.push(col.Item(i));
  } catch (e) {}
  if (!items.length) { toast("The Recycle Bin is already empty."); return; }
  var n = 0;
  for (var j = 0; j < items.length; j++) {
    try { items[j].InvokeVerb("delete"); n++; } catch (e2) {}
  }
  reload();
  toast(n ? "Asked Windows to empty the Recycle Bin (" + n + " items)." : "Could not empty the Recycle Bin.");
}

/* ------------------------------ dialogs ------------------------------ */

function hideAll() {
  $("scrim").style.display = "none";
  $("dlg").style.display = "none";
  $("palette").style.display = "none";
  $("look").style.display = "none";
  hideMenu();
}

function dlg(title, body, foot) {
  $("dlgtitle").innerHTML = title;
  $("dlgbody").innerHTML = body;
  $("dlgfoot").innerHTML = foot || '<button onclick="hideAll()">Close</button>';
  $("scrim").style.display = "block";
  $("dlg").style.display = "block";
}

function openGithub() {
  try { WSH.Run("https://github.com/gelenmedya/rustyfiles", 1, false); }
  catch (e) { toast("Open https://github.com/gelenmedya/rustyfiles in your browser."); }
}

function dlgAbout() {
  var body =
    '<div class="hero"><div class="b">rustyfiles-lite 0.3.0 &#183; win10-x64</div>' +
    '<div class="n">' + state.ram.toFixed(1) + ' MB</div>' +
    '<div class="t">the live working set of this window, read from the task manager\u2019s own numbers. Ceiling for this build: 2048 MB.</div></div>' +
    '<h3>Requirements</h3>' +
    '<span class="req"><b>Operating system</b>Windows 10, version 1809 or newer, x64 \u2014 and nothing else.</span>' +
    '<span class="req"><b>Memory</b>512 MB free to run; 2 GB ceiling enforced by the app.</span>' +
    '<span class="req"><b>Disk</b>One file, about 90 KB. No installer, no runtime to download.</span>' +
    '<span class="req"><b>Runtime</b>None \u2014 no Electron, no WebView2, no .NET. It runs on Windows\u2019 own mshta engine.</span>' +
    '<span class="req"><b>What it touches</b>Your real files, through the Windows Shell. Nothing is sent anywhere.</span>' +
    '<h3>Install / share</h3>' +
    '<pre class="cmdpre">rustyfiles-lite.hta  \u2014 double-click to run, no install\n\n# keep it with your other tools\nwinget import apps.json\n\n# or clone the source\ngit clone https://github.com/gelenmedya/rustyfiles-lite.git</pre>' +
    '<h3>Source</h3>' +
    '<span class="req"><b>Upstream</b>github.com/gelenmedya/rustyfiles (MIT) \u2014 tabs, dual panes, DirectLook.</span>' +
    '<span class="req"><b>This build</b>rustyfiles-lite \u2014 Windows 10 only, cut down for a 2 GB machine.</span>' +
    '<p dir="rtl" lang="ar" style="margin:12px 0 0;font-size:12.5px;line-height:1.7;color:#5f6368">' +
    '\u0647\u0630\u0627 \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062c \u0645\u062e\u0635\u0635 \u0644\u0623\u0646\u0638\u0645\u0629 \u0648\u064a\u0646\u062f\u0648\u0632 10 \u0641\u0642\u0637\u060c \u0645\u0644\u0641 \u0648\u0627\u062d\u062f \u064a\u0639\u0645\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0628\u062f\u0648\u0646 \u062a\u062b\u0628\u064a\u062a\u060c \u0648\u064a\u0633\u062a\u062e\u062f\u0645 \u0623\u0642\u0644 \u0645\u0646 2 \u062c\u064a\u062c\u0627\u0628\u0627\u064a\u062a \u0645\u0646 \u0627\u0644\u0631\u0627\u0645.</p>';
  var foot = '<button onclick="openGithub()">View on GitHub</button><button class="pri" onclick="hideAll()">Close</button>';
  dlg("About rustyfiles-lite", body, foot);
}

function dlgKeys() {
  var rows = [
    ["Ctrl+T / Ctrl+W", "New tab / close tab"],
    ["Ctrl+L or Alt+D", "Edit the address"],
    ["Ctrl+F", "Search this folder"],
    ["F1 or Ctrl+Shift+P", "Command palette"],
    ["Ctrl+Shift+1\u20264", "Details, grid, list, cards"],
    ["Ctrl+Shift+D", "Dual pane"],
    ["F6", "Switch pane"],
    ["Alt+P", "Preview pane"],
    ["Space", "DirectLook preview"],
    ["F2", "Rename"],
    ["Delete", "Send to the Recycle Bin"],
    ["Ctrl+Z", "Undo"],
    ["Ctrl+C / X / V", "Copy / cut / paste"],
    ["Ctrl+A", "Select all"],
    ["Ctrl+H", "Show hidden items"],
    ["Alt+\u2190 / \u2192", "Back / forward"],
    ["Backspace", "Up one level"],
    ["F5", "Refresh"]
  ];
  var h = '<table class="keys">';
  for (var i = 0; i < rows.length; i++) h += "<tr><td>" + esc(rows[i][0]) + "</td><td>" + esc(rows[i][1]) + "</td></tr>";
  h += "</table>";
  dlg("Keyboard shortcuts", h);
}

function dlgProps() {
  var p = pane();
  var it = selectedItem();
  var target = it;
  if (!target) {
    target = { name: p.path.charAt(0) === "#" ? pseudoName(p.path) : (FS.GetFileName(p.path) || p.path), path: p.path, folder: true, size: 0, date: null, type: "File folder" };
  }
  var files = 0, folders = 0;
  if (target.folder && !isArchive(target.name)) {
    try {
      var f = FS.GetFolder(target.path);
      var ef = new Enumerator(f.Files); for (; !ef.atEnd(); ef.moveNext()) files++;
      var ed = new Enumerator(f.SubFolders); for (; !ed.atEnd(); ed.moveNext()) folders++;
    } catch (e) {}
  }
  var body =
    '<div style="display:block;margin-bottom:10px">' + iconHtml(target, 2.6) +
    '<span style="font-size:14px;font-weight:bold;margin-left:12px;vertical-align:6px">' + esc(target.name) + '</span></div>' +
    '<span class="req"><b>Type</b>' + esc(typeOf(target)) + '</span>' +
    '<span class="req"><b>Location</b>' + esc(p.path) + '</span>' +
    '<span class="req"><b>Size</b>' + esc(fmtSize(target.size)) + (target.size ? " (" + target.size.toLocaleString() + " bytes)" : "") + '</span>' +
    (target.folder && !isArchive(target.name) ? '<span class="req"><b>Contains</b>' + files + " files, " + folders + " folders</span>" : "") +
    '<span class="req"><b>Modified</b>' + esc(fmtDate(target.date)) + '</span>' +
    '<span class="req"><b>Attributes</b>Read-only \u2713 &nbsp; Hidden \u2713 &nbsp; System ' + ((target.path.indexOf("System32") >= 0) ? "\u2713" : "\u2014") + '</span>';
  dlg(esc(target.name) + " Properties", body, '<button onclick="hideAll()">OK</button><button onclick="hideAll()">Cancel</button>');
}

/* ------------------------------ DirectLook ------------------------------ */

function lookOpenSel() {
  var p = pane();
  if (!p.sel.length) { toast("Select an item to preview."); return; }
  var idx = -1;
  for (var i = 0; i < p.items.length; i++) if (p.items[i].path === p.sel[0]) idx = i;
  if (idx < 0) return;
  lookIdx = idx;
  showLook();
}

function showLook() {
  var p = pane();
  var it = p.items[lookIdx];
  if (!it) { hideAll(); return; }
  $("looktitle").innerHTML = esc(it.name) + ' <span style="font-weight:normal;color:#9fb6cc;font-size:12px">' + esc(typeOf(it)) + " &#183; " + esc(fmtSize(it.size)) + "</span>";
  var h = "";
  if (isImage(it.name) && !it.folder) h = '<img src="' + fileUrl(it.path) + '" onerror="imgFail(this)" />';
  else if (isText(it.name) && !it.folder) h = "<pre>" + esc(readText(it.path, 8000)) + "</pre>";
  else if (it.folder && !isArchive(it.name)) h = '<div class="np">' + iconHtml(it, 4) + '<div style="margin-top:12px">Folder \u2014 ' + p_count(it) + " items</div></div>";
  else h = '<div class="np">' + iconHtml(it, 4) +
    '<div style="margin-top:14px">No preview available</div>' +
    '<div style="font-size:12px;color:#9fb6cc;margin-top:6px;max-width:460px">rustyfiles-lite has no decoder for &quot;.' + esc(extOf(it.name)) +
    "&quot; \u2014 double-click opens it with its registered Windows application.</div></div>";
  $("lookbody").innerHTML = h;
  $("scrim").style.display = "none";
  $("look").style.display = "block";
}

function lookStep(d) {
  var p = pane();
  if (!p.items.length) return;
  lookIdx = (lookIdx + d + p.items.length) % p.items.length;
  showLook();
}

/* ------------------------------ command palette ------------------------------ */

function paletteItems() {
  var list = [], i;
  function cmdItem(t, k, f) { list.push({ t: t, k: k, f: f }); }
  cmdItem("New folder", "Ctrl+Shift+N", newFolder);
  cmdItem("New text document", "", function () { newFile("txt", "New Text Document.txt"); });
  cmdItem("Toggle preview pane", "Alt+P", function () { toggle("preview"); });
  cmdItem("Toggle dual pane", "Ctrl+Shift+D", function () { toggle("dual"); });
  cmdItem("Toggle navigation pane", "", function () { toggle("nav"); });
  cmdItem("Show hidden items", "Ctrl+H", function () { toggle("hidden"); });
  cmdItem("Switch light / dark theme", "", function () { toggle("theme"); });
  cmdItem("Details view", "Ctrl+Shift+1", function () { setView("details"); });
  cmdItem("Grid view", "Ctrl+Shift+2", function () { setView("grid"); });
  cmdItem("List view", "Ctrl+Shift+3", function () { setView("list"); });
  cmdItem("Cards view", "Ctrl+Shift+4", function () { setView("cards"); });
  cmdItem("Sort by size", "", function () { sortBy("size"); });
  cmdItem("Select all", "Ctrl+A", selectAll);
  cmdItem("About rustyfiles-lite", "F1", dlgAbout);
  cmdItem("Keyboard shortcuts", "", dlgKeys);
  cmdItem("Open the GitHub repository", "", openGithub);
  for (i = 0; i < quick.length; i++) {
    (function (q) { list.push({ t: q.label, k: "folder", f: function () { navigate(q.path, state.active); } }); })(quick[i]);
  }
  for (i = 0; i < drives.length; i++) {
    (function (d) { if (d.ready) list.push({ t: d.label, k: "drive", f: function () { navigate(d.letter + "\\", state.active); } }); })(drives[i]);
  }
  list.push({ t: "Recycle Bin", k: "folder", f: function () { navigate(BIN, state.active); } });
  return list;
}

function openPalette() {
  $("scrim").style.display = "block";
  $("palette").style.display = "block";
  $("pq").value = "";
  fillPalette();
  $("pq").focus();
}

function fillPalette() {
  var q = $("pq").value.toLowerCase();
  var all = paletteItems();
  paletteRows = [];
  var h = "", lastSec = null, i;
  for (i = 0; i < all.length; i++) {
    var it = all[i];
    if (q && it.t.toLowerCase().indexOf(q) < 0) continue;
    var sec = it.k === "folder" || it.k === "drive" ? "Folders" : "Commands";
    if (sec !== lastSec) { h += '<div class="sec">' + sec + "</div>"; lastSec = sec; }
    paletteRows.push(it);
    h += '<div class="pr" data-i="' + (paletteRows.length - 1) + '" onclick="paletteRun(' + (paletteRows.length - 1) + ')">' +
      esc(it.t) + (it.k && it.k !== "folder" && it.k !== "drive" ? "<em>" + esc(it.k) + "</em>" : "") + "</div>";
  }
  if (!paletteRows.length) h = '<div class="sec">Nothing matches \u201C' + esc($("pq").value) + "\u201D</div>";
  $("plist").innerHTML = h;
  paletteIdx = 0;
  markPalette();
}

function markPalette() {
  var rows = $("plist").getElementsByTagName("div");
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].className === "pr") rows[i].className = (parseInt(rows[i].getAttribute("data-i"), 10) === paletteIdx) ? "pr on" : "pr";
  }
}

function paletteRun(i) {
  var it = paletteRows[i];
  hideAll();
  if (it && it.f) window.setTimeout(it.f, 0);
}

/* ------------------------------ keyboard ------------------------------ */

function keyHandler(ev) {
  ev = ev || window.event;
  var k = ev.keyCode;
  var t = ev.srcElement || ev.target;
  var typing = !!(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA"));
  var ctrl = ev.ctrlKey, alt = ev.altKey, shift = ev.shiftKey;
  var palOpen = $("palette").style.display === "block";
  var lookOpen = $("look").style.display === "block";
  var dlgOpen = $("dlg").style.display === "block";

  function stop() {
    if (ev.preventDefault) ev.preventDefault();
    ev.returnValue = false;
    return false;
  }

  if (k === 27) {
    if (palOpen || dlgOpen || lookOpen) { hideAll(); return stop(); }
    if ($("menu").style.display === "block") { hideMenu(); return stop(); }
    if (state.renaming) { cancelRename(); return stop(); }
    if (state.query) { $("q").value = ""; state.query = ""; state.searching = false; reload(); return stop(); }
    return;
  }

  if (lookOpen) {
    if (k === 32) { hideAll(); return stop(); }
    if (k === 37) { lookStep(-1); return stop(); }
    if (k === 39) { lookStep(1); return stop(); }
  }

  if (palOpen) {
    if (k === 40) { paletteIdx = Math.min(paletteRows.length - 1, paletteIdx + 1); markPalette(); return stop(); }
    if (k === 38) { paletteIdx = Math.max(0, paletteIdx - 1); markPalette(); return stop(); }
    if (k === 13) { paletteRun(paletteIdx); return stop(); }
    if (k !== 9 && !typing) return;
  }

  if (typing) return;

  if (k === 112 || (ctrl && shift && k === 80)) { openPalette(); return stop(); }
  if (ctrl && !shift && k === 76) { editPath(); return stop(); }
  if (alt && k === 68) { editPath(); return stop(); }
  if (ctrl && !shift && k === 70) { $("q").focus(); $("q").select(); return stop(); }
  if (ctrl && shift && (k === 49 || k === 50 || k === 51 || k === 52)) {
    setView(["details", "grid", "list", "cards"][k - 49]); return stop();
  }
  if (ctrl && shift && k === 68) { toggle("dual"); return stop(); }
  if (ctrl && shift && k === 78) { newFolder(); return stop(); }
  if (ctrl && k === 72) { toggle("hidden"); return stop(); }
  if (ctrl && k === 65) { selectAll(); return stop(); }
  if (ctrl && k === 90) { undo(); return stop(); }
  if (ctrl && k === 84) { addTab(); return stop(); }
  if (ctrl && k === 87) { closeTab(state.active); return stop(); }
  if (ctrl && k === 67) { clipIt("copy"); return stop(); }
  if (ctrl && k === 88) { clipIt("cut"); return stop(); }
  if (ctrl && k === 86) { paste(); return stop(); }
  if (k === 113) { startRename(); return stop(); }
  if (k === 116) { refresh(); return stop(); }
  if (k === 117) { if (state.dual) { state.active = state.active === 0 ? 1 : 0; renderAll(); } return stop(); }
  if (k === 46) { del(); return stop(); }
  if (k === 32) { if (pane().sel.length) lookOpenSel(); return stop(); }
  if (k === 13) { if (pane().sel.length) rowOpen(state.active, indexOfSel()); return stop(); }
  if (k === 8) { goUp(); return stop(); }
  if (alt && k === 37) { goHistory(-1); return stop(); }
  if (alt && k === 39) { goHistory(1); return stop(); }
  if (alt && k === 38) { goUp(); return stop(); }
  if (alt && k === 80) { toggle("preview"); return stop(); }
  if (alt && k === 13) { dlgProps(); return stop(); }
  if (k === 40) { moveSel(1, shift); return stop(); }
  if (k === 38) { moveSel(-1, shift); return stop(); }
  if (k === 36) { moveSel("home", shift); return stop(); }
  if (k === 35) { moveSel("end", shift); return stop(); }
}

function indexOfSel() {
  var p = pane();
  for (var i = 0; i < p.items.length; i++) if (p.items[i].path === p.sel[0]) return i;
  return -1;
}

/* ------------------------------ init ------------------------------ */

function bindEvents() {
  $("bback").onclick = function () { goHistory(-1); };
  $("bfwd").onclick = function () { goHistory(1); };
  $("bup").onclick = function () { goUp(); };
  $("bref").onclick = function () { refresh(); };

  $("crumbs").onclick = function (ev) {
    ev = ev || window.event;
    var t = ev.srcElement || ev.target;
    if (t && t.className === "cr") return;
    editPath();
  };
  $("pathedit").onkeydown = function (ev) {
    ev = ev || window.event;
    if (ev.keyCode === 13) { commitPath(); }
    else if (ev.keyCode === 27) { $("pathedit").style.display = "none"; }
    else return;
    if (ev.preventDefault) ev.preventDefault();
    ev.returnValue = false;
    return false;
  };
  $("pathedit").onblur = function () { $("pathedit").style.display = "none"; };

  $("q").onkeyup = function () {
    state.query = $("q").value;
    if (state.searching) { state.searching = false; loadPane(state.active); }
    applyFilter(state.active);
    renderList(state.active);
    renderStatus();
  };
  $("q").onkeydown = function (ev) {
    ev = ev || window.event;
    if (ev.keyCode === 13) { searchHere(); if (ev.preventDefault) ev.preventDefault(); ev.returnValue = false; }
    else if (ev.keyCode === 27) { $("q").value = ""; state.query = ""; state.searching = false; reload(); if (ev.preventDefault) ev.preventDefault(); }
    return false;
  };

  var panesEls = [$("scroll0"), $("tiles0"), $("scroll1"), $("tiles1")];
  for (var i = 0; i < panesEls.length; i++) {
    (function (el, idx) {
      if (!el) return;
      el.oncontextmenu = function (ev) { return bgMenu(idx > 1 ? 1 : 0, ev); };
    })(panesEls[i], i);
  }

  document.onclick = function (ev) {
    ev = ev || window.event;
    var t = ev.srcElement || ev.target;
    var m = $("menu");
    if (m.style.display === "block" && !(m.contains && m.contains(t))) hideMenu();
  };
  document.oncontextmenu = function (ev) {
    ev = ev || window.event;
    if (ev.preventDefault) ev.preventDefault();
    ev.returnValue = false;
    return false;
  };
  document.onkeydown = keyHandler;
  window.onresize = function () { layoutMain(); };
}

function boot() {
  if (BOOT_ERROR) {
    document.body.innerHTML = '<div style="padding:36px;font-family:Segoe UI,sans-serif;color:#1a1a1a">' +
      '<h2 style="font-size:18px">rustyfiles-lite could not start</h2>' +
      "<p>Windows refused to create the Shell objects this program needs (" + esc(BOOT_ERROR.message) +
      "). Check that Active Scripting is not disabled by group policy, then start the file again.</p></div>";
    return;
  }
  loadKnown();
  var start = null, i;
  for (i = 0; i < quick.length; i++) if (quick[i].label === "Documents") start = quick[i].path;
  if (!start && quick.length) start = quick[0].path;
  if (!start) start = "C:\\";
  state.panes = [newPane(start)];
  loadPane(0);
  bindEvents();
  renderAll();
  updateRam();
  window.setInterval(updateRam, 4000);
}
