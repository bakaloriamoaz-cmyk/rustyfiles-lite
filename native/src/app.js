/* =====================================================================
   rustyfiles-lite for Windows 10 — core
   Plain ES5 JScript: runs inside mshta.exe, no runtime, no dependencies.
   ===================================================================== */

var SHELL = null, FS = null, WSH = null, BOOT_ERROR = null;
try {
  SHELL = new ActiveXObject("Shell.Application");
  FS = new ActiveXObject("Scripting.FileSystemObject");
  WSH = new ActiveXObject("WScript.Shell");
} catch (e) {
  BOOT_ERROR = e;
}

var BIN = "#10";
var MAX_ROWS = 700;

var state = {
  panes: [],
  active: 0,
  dual: false,
  view: "details",
  preview: true,
  nav: true,
  hidden: false,
  theme: "light",
  query: "",
  searching: false,
  clip: null,
  undo: [],
  renaming: null,
  elapsed: 1,
  ram: 41.2
};

var quick = [];
var drives = [];
var currentCrumbs = [];
var menuActions = [];
var paletteRows = [];
var paletteIdx = 0;
var lookIdx = -1;

/* ------------------------------ helpers ------------------------------ */

function $(id) { return document.getElementById(id); }

function esc(s) {
  return String(s === null || s === undefined ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function extOf(name) {
  var i = String(name).lastIndexOf(".");
  return i > 0 ? String(name).substring(i + 1).toLowerCase() : "";
}

function fmtSize(b) {
  if (b === null || b === undefined || isNaN(b) || b < 0) return "";
  if (b < 1024) return b + " B";
  var kb = b / 1024;
  if (kb < 1024) return (kb < 10 ? Math.round(kb * 10) / 10 : Math.round(kb)) + " KB";
  var mb = kb / 1024;
  if (mb < 1024) return (mb < 10 ? Math.round(mb * 100) / 100 : Math.round(mb * 10) / 10) + " MB";
  return Math.round(mb / 1024 * 100) / 100 + " GB";
}

function fmtDate(d) {
  if (!d) return "";
  var h = d.getHours(), m = d.getMinutes();
  var ap = h >= 12 ? "PM" : "AM";
  h = h % 12; if (h === 0) h = 12;
  return (d.getMonth() + 1) + "/" + d.getDate() + "/" + d.getFullYear() + ", " + h + ":" + (m < 10 ? "0" : "") + m + " " + ap;
}

function isImage(n) { return /\.(jpg|jpeg|png|gif|bmp)$/i.test(n); }
function isText(n) { return /\.(txt|md|log|ini|cfg|conf|bat|cmd|ps1|js|css|html|htm|xml|json|toml|yaml|yml|csv|rtf)$/i.test(n); }
function isArchive(n) { return /\.(zip|rar|7z|cab|iso|jar|gz|bz2)$/i.test(n); }
function fileUrl(p) {
  return encodeURI("file:///" + String(p).replace(/\\/g, "/")).replace(/"/g, "%22").replace(/'/g, "%27");
}

function typeOf(it) {
  if (it.type) return it.type;
  var e = extOf(it.name);
  var map = {
    txt: "Text Document", md: "Markdown File", log: "Log File", ini: "Configuration settings",
    exe: "Application", dll: "Application Extension", jpg: "JPEG image", jpeg: "JPEG image",
    png: "PNG image", gif: "GIF image", bmp: "Bitmap image", zip: "Compressed (zipped) Folder",
    pdf: "PDF Document", docx: "Microsoft Word Document", doc: "Microsoft Word Document",
    xlsx: "Microsoft Excel Worksheet", xls: "Microsoft Excel Worksheet",
    pptx: "Microsoft PowerPoint Presentation", mp3: "MP3 audio file", mp4: "MP4 video file",
    lnk: "Shortcut", ttf: "TrueType font file", ps1: "Windows PowerShell script", "": "File"
  };
  if (it.folder) return "File folder";
  return map[e] || (e ? e.toUpperCase() + " file" : "File");
}

function typeColor(it) {
  if (it.folder) return "";
  var e = extOf(it.name);
  if (e === "exe" || e === "dll" || e === "msi") return "#2b7cd3";
  if (e === "jpg" || e === "jpeg" || e === "png" || e === "gif" || e === "bmp") return "#2f9e6e";
  if (e === "zip" || e === "rar" || e === "7z" || e === "cab") return "#e8a33d";
  if (e === "pdf") return "#d13438";
  if (e === "doc" || e === "docx" || e === "rtf") return "#2b579a";
  if (e === "xls" || e === "xlsx" || e === "csv") return "#217346";
  if (e === "ppt" || e === "pptx") return "#d24726";
  if (e === "mp3" || e === "wav" || e === "flac") return "#744da9";
  if (e === "mp4" || e === "mkv" || e === "avi") return "#1f4e79";
  if (e === "lnk") return "#0078d7";
  if (e === "ttf" || e === "otf") return "#333333";
  return "#8a8a8a";
}

function iconHtml(it, scale) {
  var s = scale || 1;
  var st = s === 1 ? "" : ' style="display:inline-block;-ms-transform:scale(' + s + ');transform:scale(' + s + ')"';
  if (it.folder) return '<span class="icn fol"' + st + '></span>';
  return '<span class="icn fic"' + st + '><i style="background:' + typeColor(it) + '"></i></span>';
}

function pane() { return state.panes[state.active]; }
function activeItems() { return state.panes[state.active].items || []; }

function selectedItem() {
  var p = pane();
  if (!p.sel.length) return null;
  var items = p.items || [];
  for (var i = 0; i < items.length; i++) if (items[i].path === p.sel[0]) return items[i];
  return null;
}

function itemByIndex(pi, i) {
  var items = state.panes[pi].items || [];
  return items[i] || null;
}

/* ------------------------------ known folders ------------------------------ */

function getDownloads() {
  try {
    var p = WSH.RegRead("HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\User Shell Folders\\{374DE290-123F-4565-9164-39C4925E467B}");
    p = WSH.ExpandEnvironmentStrings(p);
    if (FS.FolderExists(p)) return p;
  } catch (e) {}
  try {
    var desk = WSH.SpecialFolders("Desktop");
    var p2 = FS.BuildPath(FS.GetParentFolderName(desk), "Downloads");
    if (FS.FolderExists(p2)) return p2;
  } catch (e2) {}
  return null;
}

function safeSpecial(name) {
  try { var p = WSH.SpecialFolders(name); if (p && FS.FolderExists(p)) return p; } catch (e) {}
  return null;
}

function loadKnown() {
  quick = [];
  function add(label, path) { if (path && FS.FolderExists(path)) quick.push({ label: label, path: path }); }
  try { add("Desktop", FS.GetSpecialFolder(0).Path); } catch (e) {}
  add("Downloads", getDownloads());
  add("Documents", safeSpecial("Personal"));
  add("Pictures", safeSpecial("My Pictures"));
  add("Music", safeSpecial("My Music"));
  add("Videos", safeSpecial("My Videos"));

  drives = [];
  try {
    var d = new Enumerator(FS.Drives);
    for (; !d.atEnd(); d.moveNext()) {
      var drv = d.item();
      if (!drv.IsReady) {
        drives.push({ letter: drv.DriveLetter + ":", label: drv.DriveLetter + ":\\", total: 0, free: 0, ready: false });
        continue;
      }
      drives.push({
        letter: drv.DriveLetter + ":",
        label: (drv.VolumeName ? drv.VolumeName + " (" + drv.DriveLetter + ":)" : drv.DriveLetter + ":\\"),
        total: drv.TotalSize, free: drv.FreeSpace, ready: true
      });
    }
  } catch (e2) {}
}

/* ------------------------------ listing ------------------------------ */

function pseudoName(path) {
  if (path === BIN) return "Recycle Bin";
  if (path === "#0") return "Desktop";
  return path;
}

function isNavigable(path) {
  if (!path) return false;
  if (path.charAt(0) === "#") return true;
  try {
    if (FS.FolderExists(path)) return true;
    if (FS.FileExists(path) && isArchive(path)) return true;
  } catch (e) {}
  return false;
}

function readItems(path) {
  var res = { items: [], denied: false, total: 0 };
  if (path.charAt(0) === "#") {
    var ns0 = null;
    try { ns0 = SHELL.NameSpace(parseInt(path.substring(1), 10)); } catch (e) { ns0 = null; }
    if (!ns0) { res.denied = true; return res; }
    return fill(ns0, res);
  }
  var exists = false;
  try { exists = FS.FolderExists(path) || (FS.FileExists(path) && isArchive(path)); } catch (e2) { exists = false; }
  if (!exists) { res.denied = true; return res; }
  var ns = null;
  try { ns = SHELL.NameSpace(path); } catch (e3) { ns = null; }
  if (!ns) { res.denied = true; return res; }
  return fill(ns, res);
}

function fill(ns, res) {
  var items;
  try { items = ns.Items(); } catch (e) { res.denied = true; return res; }
  var n = 0;
  try { n = items.Count; } catch (e2) { res.denied = true; return res; }
  res.total = n;
  for (var i = 0; i < n && res.items.length < MAX_ROWS; i++) {
    var it;
    try { it = items.Item(i); } catch (e3) { continue; }
    var attrs = 0;
    try { attrs = it.Attributes; } catch (e4) {}
    var hide = ((attrs & 2) !== 0) || ((attrs & 4) !== 0);
    if (hide && !state.hidden) continue;
    var folder = false;
    try { folder = !!it.IsFolder; } catch (e5) { folder = false; }
    var d = null;
    try {
      var raw = it.ModifyDate;
      if (raw) { d = new Date(raw); if (isNaN(d.getTime())) d = null; }
    } catch (e6) { d = null; }
    var size = 0;
    try { size = Number(it.Size); if (isNaN(size)) size = 0; } catch (e7) { size = 0; }
    res.items.push({
      name: String(it.Name),
      path: String(it.Path),
      folder: folder,
      size: size,
      date: d,
      type: String(it.Type || "")
    });
  }
  return res;
}

function sortItems(items, sort) {
  var sign = sort.dir === "asc" ? 1 : -1;
  items.sort(function (a, b) {
    if (a.folder !== b.folder) return a.folder ? -1 : 1;
    var r = 0;
    if (sort.key === "name") {
      var x = a.name.toLowerCase(), y = b.name.toLowerCase();
      r = x < y ? -1 : (x > y ? 1 : 0);
    } else if (sort.key === "size") {
      r = a.size - b.size;
    } else if (sort.key === "date") {
      r = (a.date ? a.date.getTime() : 0) - (b.date ? b.date.getTime() : 0);
    } else {
      var tx = typeOf(a).toLowerCase(), ty = typeOf(b).toLowerCase();
      r = tx < ty ? -1 : (tx > ty ? 1 : 0);
      if (r === 0) { var nx = a.name.toLowerCase(), ny = b.name.toLowerCase(); r = nx < ny ? -1 : (nx > ny ? 1 : 0); }
    }
    return r * sign;
  });
  return items;
}

function loadPane(pi) {
  var p = state.panes[pi];
  var res = readItems(p.path);
  p.denied = res.denied;
  p.total = res.total;
  p.all = res.items;
  applyFilter(pi);
}

function applyFilter(pi) {
  var p = state.panes[pi];
  var list = (p.all || []).slice(0);
  if (state.query) {
    var q = state.query.toLowerCase();
    var out = [];
    for (var i = 0; i < list.length; i++) if (list[i].name.toLowerCase().indexOf(q) >= 0) out.push(list[i]);
    list = out;
  }
  p.items = sortItems(list, p.sort);
}

/* ------------------------------ navigation ------------------------------ */

function navigate(path, pi) {
  if (pi === null || pi === undefined) pi = state.active;
  if (!isNavigable(path)) { toast("Windows cannot find \u201C" + path + "\u201D. Check the spelling and try again."); return; }
  var t0 = new Date().getTime();
  var p = state.panes[pi];
  p.path = path;
  if (p.history[p.hi] !== path) {
    p.history = p.history.slice(0, p.hi + 1);
    p.history.push(path);
    p.hi = p.history.length - 1;
  }
  p.sel = [];
  p.anchor = null;
  state.query = "";
  state.searching = false;
  $("q").value = "";
  loadPane(pi);
  state.elapsed = Math.max(1, new Date().getTime() - t0);
  renderAll();
}

function goHistory(delta) {
  var p = pane();
  var h = p.hi + delta;
  if (h < 0 || h >= p.history.length) return;
  p.hi = h;
  navigate(p.history[h], state.active);
  p.hi = h;
}

function goUp() {
  var p = pane();
  if (p.path.charAt(0) === "#") return;
  var parent = null;
  try { parent = FS.GetParentFolderName(p.path); } catch (e) {}
  if (parent && parent !== p.path) navigate(parent, state.active);
}

function newPane(path) {
  return { path: path, history: [path], hi: 0, sel: [], anchor: null, sort: { key: "name", dir: "asc" }, items: [], all: [], total: 0, denied: false };
}

/* ------------------------------ selection ------------------------------ */

function rowClick(pi, i, ev) {
  ev = ev || window.event;
  if (state.renaming) return;
  var p = state.panes[pi];
  var it = itemByIndex(pi, i);
  if (!it) return;
  var changed = state.active !== pi;
  state.active = pi;
  var ids = [];
  for (var k = 0; k < p.items.length; k++) ids.push(p.items[k].path);
  var sel;
  if (ev.shiftKey && p.anchor) {
    var a = ids.indexOf(p.anchor), b = ids.indexOf(it.path);
    if (a >= 0 && b >= 0) sel = ids.slice(Math.min(a, b), Math.max(a, b) + 1);
    else sel = [it.path];
  } else if (ev.ctrlKey) {
    sel = p.sel.slice(0);
    var at = sel.indexOf(it.path);
    if (at >= 0) sel.splice(at, 1); else sel.push(it.path);
    p.anchor = it.path;
  } else {
    sel = [it.path];
    p.anchor = it.path;
  }
  p.sel = sel;
  if (changed) renderAll();
  else { renderList(pi); renderPreview(); renderStatus(); }
}

function rowOpen(pi, i) {
  var it = itemByIndex(pi, i);
  if (!it) return;
  state.active = pi;
  if (it.folder || isArchive(it.name)) { navigate(it.path, pi); return; }
  try { WSH.Run('"' + it.path + '"', 1, false); toast("Opened \u201C" + it.name + "\u201D with Windows."); }
  catch (e) { toast("Windows cannot open \u201C" + it.name + "\u201D: " + e.message); }
}

function selectAll() {
  var p = pane();
  var ids = [];
  for (var i = 0; i < p.items.length; i++) ids.push(p.items[i].path);
  p.sel = ids;
  renderList(state.active);
  renderStatus();
}

function clearSel() {
  var p = pane();
  if (!p.sel.length) return;
  p.sel = [];
  renderList(state.active);
  renderPreview();
  renderStatus();
}

function moveSel(delta, extend) {
  var p = pane();
  if (!p.items.length) return;
  var ids = [];
  for (var i = 0; i < p.items.length; i++) ids.push(p.items[i].path);
  var cur = p.sel.length ? ids.indexOf(p.sel[0]) : -1;
  var next;
  if (delta === "end") next = ids.length - 1;
  else if (delta === "home") next = 0;
  else if (delta > 0) next = Math.min(ids.length - 1, cur + 1);
  else next = Math.max(0, cur <= 0 ? 0 : cur - 1);
  if (next < 0) next = 0;
  if (extend && p.anchor) {
    var a = ids.indexOf(p.anchor);
    p.sel = ids.slice(Math.min(a, next), Math.max(a, next) + 1);
  } else {
    p.sel = [ids[next]];
    p.anchor = ids[next];
  }
  renderList(state.active);
  renderPreview();
  renderStatus();
  scrollSelIntoView();
}

function scrollSelIntoView() {
  var p = pane();
  if (!p.sel.length) return;
  var idx = -1, i;
  for (i = 0; i < p.items.length; i++) if (p.items[i].path === p.sel[0]) { idx = i; break; }
  if (idx < 0) return;
  var el = document.getElementById("row_" + state.active + "_" + idx);
  if (el && el.scrollIntoView) { try { el.scrollIntoView(false); } catch (e) {} }
}

/* ------------------------------ rendering ------------------------------ */

function applyBody() {
  var c = [];
  if (state.theme === "dark") c.push("dark");
  if (!state.preview) c.push("noprev");
  if (state.dual) c.push("dual");
  if (!state.nav) c.push("nonav");
  if (state.view !== "details") c.push("tileview");
  document.body.className = c.join(" ");
}

function layoutMain() {
  var cmds = $("cmds");
  if (cmds) $("main").style.top = (34 + 38 + cmds.offsetHeight) + "px";
}

function renderAll() {
  applyBody();
  renderTabs();
  renderNav();
  renderAddress();
  renderList(0);
  if (state.dual) renderList(1);
  renderPreview();
  renderStatus();
  renderButtons();
  layoutMain();
}

function renderButtons() {
  var p = pane();
  var views = ["details", "grid", "list", "cards"];
  for (var i = 0; i < views.length; i++) {
    var b = $("v-" + views[i]);
    if (b) b.className = state.view === views[i] ? "cmd on" : "cmd";
  }
  $("btnprev").className = state.preview ? "cmd on" : "cmd";
  $("btnhidden").className = state.hidden ? "cmd on" : "cmd";
  $("btndual").className = state.dual ? "cmd on" : "cmd";
  $("btnnav").className = state.nav ? "cmd on" : "cmd";
  $("btnundo").disabled = state.undo.length === 0;
  $("bback").disabled = p.hi <= 0;
  $("bfwd").disabled = p.hi >= p.history.length - 1;
  $("bup").disabled = p.path.charAt(0) === "#";
  var ars = document.getElementsByTagName("span");
  for (var j = 0; j < ars.length; j++) {
    var s = ars[j];
    if (s.className === "ar") s.innerHTML = (s.getAttribute("data-k") === p.sort.key) ? (p.sort.dir === "asc" ? "&#9650;" : "&#9660;") : "";
  }
}

function renderTabs() {
  var h = "";
  for (var i = 0; i < state.panes.length; i++) {
    var p = state.panes[i];
    var label = p.path.charAt(0) === "#" ? pseudoName(p.path) : (p.path.split("\\").pop() || p.path);
    h += '<div class="tab' + (i === state.active ? " on" : "") + '" onclick="switchTab(' + i + ')" title="' + esc(p.path) + '">' +
      esc(label) + '<span class="x" onclick="closeTab(' + i + ',event)">&#10005;</span></div>';
  }
  h += '<span id="newtab" onclick="addTab()" title="New tab (Ctrl+T)">+</span>';
  $("tabs").innerHTML = h;
}

function switchTab(i) {
  if (i === state.active) return;
  state.active = i;
  state.query = "";
  $("q").value = "";
  renderAll();
}

function addTab() {
  var src = pane();
  state.panes.push(newPane(src.path));
  state.active = state.panes.length - 1;
  renderAll();
}

function closeTab(i) {
  if (state.panes.length === 1) { toast("This is the last tab \u2014 the window stays open."); return; }
  state.panes.splice(i, 1);
  if (state.active >= state.panes.length) state.active = state.panes.length - 1;
  renderAll();
}

function sectionHtml(title, rows) {
  var h = '<div class="nv hd" onclick="toggleSection(\'' + title + '\')"><span class="tw">&#9662;</span><span class="lb">' + esc(title) + '</span></div>';
  h += rows;
  return h;
}

var openSections = { quick: true, pc: true };
function toggleSection(k) { openSections[k] = !openSections[k]; renderNav(); }

function navRow(path, label, icon, depth, extra) {
  var on = pane().path === path ? " on" : "";
  var pad = 22 + depth * 14;
  var js = jsStr(path);
  return '<div class="nv' + on + '" style="padding-left:' + pad + 'px" onclick="navigate(\'' + js + '\')" ' +
    'oncontextmenu="navMenu(\'' + js + '\',event)" title="' + esc(path) + '">' +
    '<span class="lb">' + icon + esc(label) + '</span>' + (extra || "") + '</div>';
}

function renderNav() {
  var h = "";
  var i;
  h += '<div class="nv hd" onclick="toggleSection(\'quick\')"><span class="tw">' + (openSections.quick ? "&#9662;" : "&#9656;") + '</span><span class="lb">Quick access</span></div>';
  if (openSections.quick) {
    for (i = 0; i < quick.length; i++) h += navRow(quick[i].path, quick[i].label, '<span class="icn fol" style="margin-right:6px"></span>', 1);
  }
  h += '<div class="nv hd" onclick="toggleSection(\'pc\')"><span class="tw">' + (openSections.pc ? "&#9662;" : "&#9656;") + '</span><span class="lb">This PC</span></div>';
  if (openSections.pc) {
    for (i = 0; i < drives.length; i++) {
      var d = drives[i];
      var pct = d.total ? Math.round((d.total - d.free) / d.total * 100) : 0;
      var bar = d.ready ? '<div style="position:absolute;left:22px;right:8px;bottom:2px;height:3px;background:#dcdcdc"><i style="display:block;height:3px;width:' + pct + '%;background:#0078d7"></i></div>' : "";
      h += '<div class="nv' + (pane().path === d.letter + "\\" ? " on" : "") + '" style="padding-left:22px;height:30px;line-height:22px" ' +
        'onclick="navigate(\'' + jsStr(d.letter + "\\") + '\')" title="' + esc(d.label) + (d.ready ? " \u2014 " + fmtSize(d.free) + " free" : " \u2014 no media") + '">' +
        '<span class="lb"><span class="icn" style="display:inline-block;width:14px;height:9px;background:#5b6b8c;margin-right:6px;vertical-align:1px"></span>' + esc(d.label) + '</span>' + bar + '</div>';
    }
    for (i = 0; i < quick.length; i++) h += navRow(quick[i].path, quick[i].label, '<span class="icn fol" style="margin-right:6px"></span>', 1);
  }
  h += '<div class="nv sp"></div>';
  h += navRow(BIN, "Recycle Bin", '<span class="icn" style="display:inline-block;width:12px;height:12px;border:1.5px solid #0078d7;margin-right:7px;vertical-align:-2px"></span>', 0);

  var used = 0, total = 0;
  for (i = 0; i < drives.length; i++) if (drives[i].ready && drives[i].letter === "C:") { total = drives[i].total; used = total - drives[i].free; }
  var p2 = total ? Math.round(used / total * 100) : 0;
  h += '<div id="navfoot"><div class="ln">Local Disk (C:)<b>' + fmtSize(total - used) + ' free</b></div>' +
    '<div class="bar"><i style="width:' + p2 + '%"></i></div>' +
    '<div class="ln">' + fmtSize(total) + ' total<b>' + p2 + '% used</b></div>' +
    '<div class="ln" style="border-top:1px solid #e4e4e4;margin-top:7px;padding-top:6px">rustyfiles-lite 0.3.0<b>win10-x64</b></div></div>';

  $("nav").innerHTML = h;
}

function crumbsOf(path) {
  if (path.charAt(0) === "#") return [{ label: pseudoName(path), path: path }];
  if (path.indexOf("\\\\") === 0) return [{ label: path, path: path }];
  var parts = path.split("\\");
  var out = [], acc = "";
  for (var i = 0; i < parts.length; i++) {
    if (i === 0) acc = parts[0];
    else acc = acc + "\\" + parts[i];
    out.push({ label: parts[i], path: acc });
  }
  return out;
}

function renderAddress() {
  var p = pane();
  currentCrumbs = crumbsOf(p.path);
  var h = "";
  for (var i = 0; i < currentCrumbs.length; i++) {
    if (i > 0) h += '<span class="sep">&#9656;</span>';
    h += '<span class="cr" onclick="gotoCrumb(' + i + ')" title="' + esc(currentCrumbs[i].path) + '">' + esc(currentCrumbs[i].label) + '</span>';
  }
  $("crumbs").innerHTML = h;
  $("pathedit").value = p.path;
  $("q").placeholder = "Search " + (currentCrumbs.length ? currentCrumbs[currentCrumbs.length - 1].label : "");
}

function gotoCrumb(i) { navigate(currentCrumbs[i].path, state.active); }

function editPath() {
  var el = $("pathedit");
  el.value = pane().path;
  el.style.display = "block";
  el.focus();
  el.select();
}

function commitPath() {
  var el = $("pathedit");
  var v = el.value;
  el.style.display = "none";
  if (!v || v === pane().path) return;
  navigate(v, state.active);
}

function dateCell(it) { return '<td class="dim">' + esc(fmtDate(it.date)) + '</td>'; }

function sizeCell(it) {
  if (it.folder && !isArchive(it.name)) return '<td class="num"></td>';
  return '<td class="num">' + esc(fmtSize(it.size)) + '</td>';
}

function renderList(pi) {
  if (state.renaming) return;
  var p = state.panes[pi];
  var items = p.items || [];
  var rows = "", tiles = "", i;
  for (i = 0; i < items.length; i++) {
    var it = items[i];
    var on = p.sel.indexOf(it.path) >= 0;
    var cls = (on ? "sel" : "") + (state.clip && state.clip.mode === "cut" && state.clip.paths.indexOf(it.path) >= 0 ? " cut" : "");
    var safe = esc(it.name);
    if (state.view === "details") {
      rows += '<tr id="row_' + pi + '_' + i + '" class="' + cls + '" onclick="rowClick(' + pi + ',' + i + ',event)" ' +
        'ondblclick="rowOpen(' + pi + ',' + i + ')" oncontextmenu="rowMenu(' + pi + ',' + i + ',event)" title="' + safe + '">' +
        '<td>' + iconHtml(it, 1) + ' ' + safe + '</td>' + dateCell(it) +
        '<td class="dim">' + esc(typeOf(it)) + '</td>' + sizeCell(it) + '</tr>';
    } else {
      var media = (isImage(it.name) && !it.folder)
        ? '<img class="thumb" src="' + fileUrl(it.path) + '" onerror="imgFail(this)" />'
        : iconHtml(it, state.view === "grid" ? 2.4 : 1.6);
      var sub = state.view === "grid" ? "" : '<div class="sub">' + esc(typeOf(it)) + (it.folder && !isArchive(it.name) ? "" : " \u00B7 " + esc(fmtSize(it.size))) + '</div>';
      tiles += '<div class="cell ' + (state.view === "grid" ? "g" : state.view === "list" ? "l" : "c") + " " + cls + '" ' +
        'id="row_' + pi + '_' + i + '" onclick="rowClick(' + pi + ',' + i + ',event)" ondblclick="rowOpen(' + pi + ',' + i + ')" ' +
        'oncontextmenu="rowMenu(' + pi + ',' + i + ',event)" title="' + safe + '">' +
        media + '<div class="nm">' + safe + '</div>' + sub + '</div>';
    }
  }
  var tbody = $("rows" + pi);
  var tl = $("tiles" + pi);
  if (tbody) tbody.innerHTML = rows;
  if (tl) tl.innerHTML = tiles;
  renderEmpty(pi);
}

function renderEmpty(pi) {
  var p = state.panes[pi];
  var el = $("empty" + pi);
  if (!el) return;
  var h = "";
  if (state.query) {
    h = '<div class="big">&#128269;</div><div class="t">No items match \u201C' + esc(state.query) + '\u201D</div>' +
      '<div>Press Enter to search this folder\u2019s subfolders.</div>';
  } else if (p.denied) {
    h = '<div class="big">&#128274;</div><div class="t">Access is denied</div>' +
      '<div>You don\u2019t have permission to open this folder. Run rustyfiles-lite as administrator to see it.</div>' +
      '<button onclick="cmd(\'toggle:hidden\')">Show hidden items instead</button>';
  } else if (!p.items.length) {
    if (p.path.charAt(0) === "#") {
      h = '<div class="big">&#128465;</div><div class="t">Recycle Bin is empty</div><div>Items you delete are kept here until you empty the Bin.</div>';
    } else if (/^[a-z]:\\?$/i.test(p.path)) {
      h = '<div class="big">&#9678;</div><div class="t">Insert a disc</div><div>Insert a disc into ' + esc(p.path) + '.</div>';
    } else {
      h = '<div class="big">&#128193;</div><div class="t">This folder is empty.</div><div>Press Ctrl+Shift+N to create a new folder here.</div>';
    }
  }
  if (!h) { el.style.display = "none"; el.innerHTML = ""; return; }
  el.innerHTML = h;
  el.style.display = "block";
}

function imgFail(el) {
  var box = document.createElement("div");
  box.className = "box";
  box.innerHTML = '<div style="color:#6e6e6e;font-size:12px">Preview unavailable</div>';
  if (el.parentNode) el.parentNode.replaceChild(box, el);
}

function renderPreview() {
  var el = $("pvbody");
  if (!state.preview) return;
  var it = selectedItem();
  if (!it) {
    el.innerHTML = '<div style="text-align:center;color:#5f6368;padding:40px 6px">' +
      '<div style="font-size:26px;color:#b8b8b8">&#8681;</div>' +
      '<div style="font-size:12.5px;margin-top:6px">Select a file to preview it</div>' +
      '<div style="font-size:11.5px;color:#8a8a8a">Space opens DirectLook for the selected item.</div></div>';
    return;
  }
  var h = "";
  if (isImage(it.name) && !it.folder) {
    h += '<img src="' + fileUrl(it.path) + '" onerror="imgFail(this)" />';
  } else if (isText(it.name) && !it.folder) {
    h += '<pre>' + esc(readText(it.path, 4000)) + '</pre>';
  } else {
    h += '<div class="box">' + iconHtml(it, 3) + '<div style="margin-top:12px;color:#5f6368;font-size:12px">' +
      (it.folder && !isArchive(it.name) ? "Folder \u2014 " + (p_count(it)) + " items" : "No preview available") + '</div></div>';
  }
  h += '<div id="pvname">' + esc(it.name) + '</div><div id="pvtype">' + esc(typeOf(it)) + '</div>';
  if (!it.folder && !isText(it.name) && !isImage(it.name)) {
    h += '<button class="cmd" style="border:1px solid #cccccc;width:100%" onclick="lookOpenSel()">Open with DirectLook</button>';
  }
  h += '<div id="pvdl" style="margin-top:10px">' +
    '<div class="r"><b>Type</b><span>' + esc(typeOf(it)) + '</span></div>' +
    '<div class="r"><b>Size</b><span>' + esc(fmtSize(it.size)) + (it.size ? " (" + it.size.toLocaleString() + " bytes)" : "") + '</span></div>' +
    '<div class="r"><b>Modified</b><span>' + esc(fmtDate(it.date)) + '</span></div>' +
    '<div class="r"><b>Location</b><span>' + esc(pane().path) + '</span></div></div>';
  el.innerHTML = h;
}

function p_count(it) {
  var res = readItems(it.path);
  return res.total;
}

function readText(path, max) {
  try {
    var f = FS.OpenTextFile(path, 1, false, -2);
    var s = f.Read(max);
    f.Close();
    return s;
  } catch (e) {
    return "This file cannot be read as text.\r\n\r\n" + e.message;
  }
}

function renderStatus() {
  var p = pane();
  var selSize = 0, i;
  for (i = 0; i < p.sel.length; i++) {
    for (var j = 0; j < p.items.length; j++) if (p.items[j].path === p.sel[i]) selSize += p.items[j].size || 0;
  }
  var left;
  if (p.sel.length) {
    left = "<b>" + p.sel.length + "</b> item" + (p.sel.length > 1 ? "s" : "") + " selected <i>" + esc(fmtSize(selSize)) + "</i>";
  } else {
    left = "<b>" + p.items.length + "</b> item" + (p.items.length === 1 ? "" : "s") +
      (p.total > p.items.length ? " <i>of " + p.total + " (showing first " + MAX_ROWS + ")</i>" : "") +
      "<i>" + esc(p.path.charAt(0) === "#" ? pseudoName(p.path) : p.path) + "</i>";
  }
  var pct = Math.min(100, state.ram / 2048 * 100);
  var right = "opened in " + state.elapsed + " ms" +
    '<span class="bar"><i style="width:' + Math.max(pct, 0.8) + '%"></i></span>' +
    "RAM <b>" + state.ram.toFixed(1) + " MB</b> / 2048 MB";
  $("stl").innerHTML = left;
  $("str").innerHTML = right;
}

/* ------------------------------ memory ------------------------------ */

function updateRam() {
  var bytes = 0;
  try {
    var wmi = GetObject("winmgmts:{impersonationLevel=impersonate}!\\\\.\\root\\cimv2");
    var col = wmi.ExecQuery("SELECT WorkingSetSize FROM Win32_Process WHERE Name='mshta.exe'");
    var e = new Enumerator(col);
    var total = 0, count = 0;
    for (; !e.atEnd(); e.moveNext()) { total += e.item().WorkingSetSize; count++; }
    if (count > 0) bytes = total;
  } catch (err) { bytes = 0; }
  if (bytes > 0) state.ram = Math.round(bytes / 1048576 * 10) / 10;
  $("ramval").innerHTML = state.ram.toFixed(1) + " MB";
  var pct = Math.min(100, state.ram / 2048 * 100);
  $("ramfill").style.width = Math.max(pct, 0.6) + "%";
  renderStatus();
}
