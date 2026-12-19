export type Kind = "dir" | "file" | "virtual";

export interface Node {
  id: string;
  name: string;
  kind: Kind;
  parent: string | null;
  children?: string[];
  ext?: string;
  size?: number;
  modified: string;
  hidden?: boolean;
  system?: boolean;
  img?: string;
  content?: string;
  link?: string;
  /** present while the entry sits in the Recycle Bin */
  bin?: boolean;
  origin?: string;
}

export const VIRTUAL = new Set(["quick", "thispc", "folders", "recycle", "network"]);

const d = (id: string, name: string, parent: string, children: string[], extra: Partial<Node> = {}): Node => ({
  id,
  name,
  kind: "dir",
  parent,
  children,
  modified: "2026-01-12T08:00",
  ...extra,
});

const f = (
  id: string,
  name: string,
  parent: string,
  size: number,
  modified: string,
  extra: Partial<Node> = {}
): Node => ({ id, name, kind: "file", parent, size, modified, ext: extOf(name), ...extra });

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : "";
}

const LICENSE = `MIT License

Copyright (c) 2026 gelenmedya

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.`;

const SETTINGS = `# %APPDATA%\\rustyfiles-lite\\settings.toml
appearance = "light"        # light | dark | follow-system
renderer  = "auto"          # gpu | cpu  (cpu saves ~180 MB on iGPU machines)
keep_running_in_background = false
show_hidden_items = false
preview_pane = true

[advanced]
max_cache_mb = 128          # hard ceiling: never exceed it
index_drives = ["C:"]
watch_folders = true
`;

const README_MD = `# rustyfiles-lite

A file manager for **Windows 10 only**, cut down from rustyfiles until it runs
happily on a machine with 2 GB of RAM.

## What is in

- Tabs, dual panes, sidebar with pinned folders
- Details / grid / list / cards views, sortable columns
- Preview pane and Space-bar DirectLook
- Recycle Bin, bulk rename, undo (Ctrl+Z)
- Command palette on F1 or Ctrl+Shift+P
- Own copy engine, name index for instant search

## What was cut

macOS, the Dock, the desktop shell, the video decoder, HyperSearch.
Everything that needed a second process or a 300 MB working set.

## Requirements

| | |
|---|---|
| OS | Windows 10 1809 or newer, x64 |
| RAM | 512 MB free — hard ceiling 2 GB |
| Disk | 41 MB |
| Runtime | none: no Electron, no WebView2 |
`;

const NOTLAR = `Q4 hedefleri
-----------
1. Kurulum boyutunu 50 MB altinda tut
2. 100.000 dosyali klasoru 150 ms icinde ac
3. RAM tavanini 2 GB'da kilitle
4. Win10 1809 uzerinde test et (CI'da var)

Not: DirectLook (Space) onizlemesi 90 ms'de acilmali.
`;

const TOPLANTI = `Toplanti notlari — 14 Ocak 2026, 09:30
Katilimcilar: Ada, Mert, Deniz

1. rustyfiles-lite, orijinal projeden fork edilecek.
2. macOS destegi cikariliyor; rf-mac ve rf-linux crate'leri siliniyor.
3. Hedef: 2 GB RAM'i asmayan bir makinede 60 fps kaydirma.
4. CI: GitHub Actions, sadece windows-2019 runner.
5. Sürüm notlari her release'te VirusTotal baglantisiyla yayinlanacak.
`;

const KURULUM = `rustyfiles-lite kurulumu
========================
1. GitHub Releases'ten rustyfiles-lite-win-Setup.exe indir
2. Sag tik > Yonetici olarak calistir (admin sifresi gerekmez)
3. Bitti — Start menu'ye eklenir, kendini gunceller

Scoop icin:
  scoop bucket add rustyfiles-lite https://github.com/gelenmedya/scoop-rustyfiles
  scoop install rustyfiles-lite/rustyfiles-lite
`;

function seed(): Record<string, Node> {
  const n: Node[] = [];
  const push = (node: Node) => n.push(node);

  /* ---- virtual locations ---- */
  push({ id: "quick", name: "Quick access", kind: "virtual", parent: null, children: ["downloads", "documents", "pictures", "desktop", "videos", "pf-rustyfiles"], modified: "" });
  push({ id: "thispc", name: "This PC", kind: "virtual", parent: null, children: ["folders", "c", "d", "network"], modified: "" });
  push({ id: "folders", name: "Folders", kind: "virtual", parent: "thispc", children: ["desktop", "documents", "downloads", "music", "pictures", "videos"], modified: "" });
  push({ id: "recycle", name: "Recycle Bin", kind: "virtual", parent: null, children: ["bin-taslak"], modified: "" });
  push({ id: "network", name: "Network", kind: "virtual", parent: "thispc", children: [], modified: "" });

  /* ---- drives ---- */
  push({ id: "c", name: "Local Disk (C:)", kind: "dir", parent: "thispc", children: ["pf", "pf86", "users", "windows", "perflogs"], modified: "2026-01-14T07:12", ext: "" });
  push({ id: "d", name: "DVD RW Drive (D:)", kind: "dir", parent: "thispc", children: [], modified: "2019-06-02T12:00", ext: "" });

  /* ---- C:\\Program Files ---- */
  push(d("pf", "Program Files", "c", ["pf-rustyfiles", "pf-common"], { modified: "2026-01-14T07:10" }));
  push(d("pf-rustyfiles", "rustyfiles", "pf", ["rf-exe", "rf-launcher", "rf-settings", "rf-license", "rf-readme", "rf-assets"], { modified: "2026-01-14T07:10" }));
  push(d("rf-assets", "assets", "pf-rustyfiles", ["rf-font"], { modified: "2026-01-14T07:10" }));
  push(d("pf-common", "Common Files", "pf", ["cf-ole"], { modified: "2025-11-03T18:22" }));
  push(d("pf86", "Program Files (x86)", "c", [], { modified: "2025-09-21T11:04" }));

  /* ---- C:\\Users\\Ada ---- */
  push(d("users", "Users", "c", ["ada"], { modified: "2025-12-30T20:15" }));
  push(d("ada", "Ada", "users", ["desktop", "documents", "downloads", "music", "pictures", "videos", "onedrive"], { modified: "2026-01-14T08:41" }));
  push(d("desktop", "Desktop", "ada", ["d-notlar", "d-sunum", "d-butce", "d-kisayol"], { modified: "2026-01-14T08:41" }));
  push(d("documents", "Documents", "ada", ["doc-butce", "doc-sozlesme", "doc-toplanti", "doc-proje", "documents-arsiv"], { modified: "2026-01-13T17:55" }));
  push(d("documents-arsiv", "Arsiv", "documents", ["ar-2024", "ar-eski"], { modified: "2025-12-19T10:02" }));
  push(d("downloads", "Downloads", "ada", ["dl-rf", "dl-vs", "dl-foto", "dl-readme", "dl-not"], { modified: "2026-01-14T07:11" }));
  push(d("music", "Music", "ada", ["mus-playlist"], { modified: "2025-10-08T21:40" }));
  push(d("pictures", "Pictures", "ada", ["pic-amalfi", "pic-desk", "pic-ekran", "pic-screens"], { modified: "2026-01-09T19:26" }));
  push(d("pic-screens", "Ekran Goruntuleri", "pictures", ["scr-1", "scr-2"], { modified: "2025-12-19T09:33" }));
  push(d("videos", "Videos", "ada", ["vid-tatil", "vid-kayit"], { modified: "2025-12-28T22:14" }));
  push(d("onedrive", "OneDrive", "ada", [], { modified: "2026-01-02T09:00" }));

  /* ---- C:\\Windows ---- */
  push(d("windows", "Windows", "c", ["win-explorer", "win-notepad", "win-regedit", "win-ini", "system32"], { modified: "2026-01-11T03:44" }));
  push(d("system32", "System32", "windows", ["s-kernel", "s-user", "s-ntdll"], { modified: "2026-01-11T03:44", hidden: true }));
  push(d("perflogs", "PerfLogs", "c", [], { modified: "2019-03-18T09:00" }));

  /* ---- files ---- */
  push(f("d-notlar", "hedefler.txt", "desktop", 2458, "2026-01-14T08:41", { content: NOTLAR }));
  push(f("d-sunum", "sunum-q4.pptx", "desktop", 4931235, "2026-01-13T16:20"));
  push(f("d-butce", "butce-taslak.xlsx", "desktop", 274432, "2026-01-12T11:05"));
  push(f("d-kisayol", "Bu Bilgisayar.lnk", "desktop", 1204, "2025-12-01T10:12", { link: "This PC" }));

  push(f("doc-butce", "butce-2026.xlsx", "documents", 319488, "2026-01-13T17:55"));
  push(f("doc-sozlesme", "sozlesme-mevzuat.pdf", "documents", 1468006, "2026-01-09T14:32"));
  push(f("doc-toplanti", "toplanti-notlari.txt", "documents", 8294, "2026-01-14T09:30", { content: TOPLANTI }));
  push(f("doc-proje", "proje-takvimi.docx", "documents", 98304, "2026-01-07T13:47"));
  push(f("ar-2024", "butce-2024.xlsx", "documents-arsiv", 219136, "2024-12-22T16:10"));
  push(f("ar-eski", "eski-rapor.docx", "documents-arsiv", 75776, "2025-01-15T09:12"));

  push(f("dl-rf", "rustyfiles-win-Setup.exe", "downloads", 54945382, "2026-01-14T07:11"));
  push(f("dl-vs", "VSCodeSetup-x64-1.98.2.exe", "downloads", 109051904, "2025-12-11T08:03"));
  push(
    f("dl-foto", "foto-arsiv.zip", "downloads", 228589568, "2025-11-30T21:19", {
      kind: "dir",
      children: ["zip-1", "zip-2", "zip-3"],
    })
  );
  push(f("zip-1", "IMG_20250817_1832.jpg", "dl-foto", 3355443, "2025-08-17T18:32", { img: "images/amalfi-coast.jpg" }));
  push(f("zip-2", "IMG_20250817_1833.jpg", "dl-foto", 2936012, "2025-08-17T18:33", { img: "images/desk-setup.jpg" }));
  push(
    f("zip-3", "icindekiler.txt", "dl-foto", 412, "2025-11-30T21:19", {
      content:
        "foto-arsiv.zip — 3 nesne, 6.19 MB (sıkıştırılmış 218 MB)\n\n1. IMG_20250817_1832.jpg   3.20 MB\n2. IMG_20250817_1833.jpg   2.80 MB\n3. icindekiler.txt          412 B\n\nArşiv, rustyfiles-lite tarafından klasör gibi açıldı.\n",
    })
  );
  push(f("dl-readme", "README-rustyfiles.md", "downloads", 14543, "2026-01-14T07:09", { content: README_MD }));
  push(f("dl-not", "kurulum-notu.txt", "downloads", 1128, "2026-01-14T07:12", { content: KURULUM }));

  push(f("mus-playlist", "calma-listesi.mp3", "music", 9122611, "2025-10-08T21:40"));

  push(f("pic-amalfi", "amalfi-coast.jpg", "pictures", 3355443, "2025-08-17T18:32", { img: "images/amalfi-coast.jpg" }));
  push(f("pic-desk", "desk-setup.jpg", "pictures", 2936012, "2026-01-06T08:14", { img: "images/desk-setup.jpg" }));
  push(f("pic-ekran", "ekran-goruntusu-2026-01-08.png", "pictures", 862208, "2026-01-08T12:55"));
  push(f("scr-1", "Screenshot 2025-11-02 211403.png", "pic-screens", 1258291, "2025-11-02T21:14"));
  push(f("scr-2", "Screenshot 2025-12-19 093311.png", "pic-screens", 991232, "2025-12-19T09:33"));

  push(f("vid-tatil", "tatil-2025.mp4", "videos", 851707494, "2025-12-28T22:14"));
  push(f("vid-kayit", "ekran-kaydi-01.mp4", "videos", 48549888, "2026-01-04T19:47"));

  push(f("win-explorer", "explorer.exe", "windows", 5345792, "2025-10-14T05:31"));
  push(f("win-notepad", "notepad.exe", "windows", 219136, "2025-10-14T05:31"));
  push(f("win-regedit", "regedit.exe", "windows", 421888, "2025-10-14T05:31"));
  push(f("win-ini", "win.ini", "windows", 1128, "2019-03-18T09:00", { hidden: true, content: "; for 16-bit app support\n[fonts]\n[extensions]\n[mci extensions]\n[files]\n[Mail]\nMAPI=1\n" }));
  push(f("s-kernel", "kernel32.dll", "system32", 775168, "2025-10-14T05:31", { system: true }));
  push(f("s-user", "user32.dll", "system32", 1667072, "2025-10-14T05:31", { system: true }));
  push(f("s-ntdll", "ntdll.dll", "system32", 2207744, "2025-10-14T05:31", { system: true }));

  push(f("rf-exe", "rustyfiles.exe", "pf-rustyfiles", 13212672, "2026-01-14T07:10"));
  push(f("rf-launcher", "rf-launcher.exe", "pf-rustyfiles", 325632, "2026-01-14T07:10"));
  push(f("rf-settings", "settings.toml", "pf-rustyfiles", 2148, "2026-01-14T07:10", { content: SETTINGS }));
  push(f("rf-license", "LICENSE", "pf-rustyfiles", 1084, "2026-01-14T07:10", { content: LICENSE }));
  push(f("rf-readme", "README.md", "pf-rustyfiles", 14543, "2026-01-14T07:09", { content: README_MD }));
  push(f("rf-font", "InalSans-Regular.ttf", "rf-assets", 86016, "2026-01-14T07:10"));
  push(f("cf-ole", "ole32.dll", "pf-common", 1992294, "2025-10-14T05:31", { system: true }));

  push(f("bin-taslak", "taslak-rapor.docx", "recycle", 65536, "2026-01-11T15:20", { bin: true, origin: "documents" }));

  const map: Record<string, Node> = {};
  for (const node of n) map[node.id] = node;
  return map;
}

export const initialNodes = seed();

/* ---------------- helpers ---------------- */

export function typeLabel(node: Node): string {
  if (node.kind === "virtual") {
    if (node.id === "recycle") return "System Folder";
    if (node.id === "network") return "Network Location";
    if (node.id === "quick") return "System Folder";
    return "System Folder";
  }
  if (node.kind === "dir") {
    if (node.id === "c") return "Local Disk";
    if (node.id === "d") return "DVD RW Drive";
    if (node.ext === "zip") return "Compressed (zipped) Folder";
    return "File folder";
  }
  const e = node.ext ?? "";
  const table: Record<string, string> = {
    txt: "Text Document",
    md: "Markdown File",
    toml: "TOML File",
    exe: "Application",
    dll: "Application Extension",
    jpg: "JPEG image",
    jpeg: "JPEG image",
    png: "PNG image",
    zip: "Compressed (zipped) Folder",
    pdf: "PDF Document",
    docx: "Microsoft Word Document",
    xlsx: "Microsoft Excel Worksheet",
    pptx: "Microsoft PowerPoint Presentation",
    mp3: "MP3 audio file",
    mp4: "MP4 video file",
    lnk: "Shortcut",
    ttf: "TrueType font file",
    ini: "Configuration settings",
    "": "File",
  };
  if (node.system && (e === "dll" || e === "ini")) return "System file";
  return table[e] ?? `${e.toUpperCase()} file`;
}

export function formatSize(bytes?: number): string {
  if (bytes === undefined) return "";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb < 10 ? mb.toFixed(2) : mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatDate(iso: string): string {
  if (!iso) return "";
  const [date, time] = iso.split("T");
  const [y, m, day] = date.split("-").map(Number);
  const [hh, mm] = (time ?? "00:00").split(":").map(Number);
  const ampm = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${m}/${day}/${y}, ${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
}

export function folderSize(id: string, nodes: Record<string, Node>): number {
  const node = nodes[id];
  if (!node) return 0;
  if (node.kind === "file") return node.size ?? 0;
  if (node.kind === "virtual") return 0;
  return (node.children ?? []).reduce((sum, cid) => sum + folderSize(cid, nodes), 0);
}

export function countDescendants(id: string, nodes: Record<string, Node>): number {
  const node = nodes[id];
  if (!node || node.kind !== "dir") return 0;
  let total = 0;
  for (const cid of node.children ?? []) {
    const child = nodes[cid];
    if (!child) continue;
    total += 1 + countDescendants(cid, nodes);
  }
  return total;
}

export function crumbs(id: string, nodes: Record<string, Node>): { id: string; name: string }[] {
  const out: { id: string; name: string }[] = [];
  let cur: Node | undefined = nodes[id];
  let guard = 0;
  while (cur && guard++ < 32) {
    out.unshift({ id: cur.id, name: cur.name });
    cur = cur.parent ? nodes[cur.parent] : undefined;
  }
  return out;
}

export function displayPath(id: string, nodes: Record<string, Node>): string {
  return crumbs(id, nodes)
    .map((c) => c.name)
    .join(" \\ ");
}

/** Accepts "C:\\Users\\Ada\\Documents", "C:/Users/Ada", "This PC > Documents"… */
export function resolvePath(input: string, nodes: Record<string, Node>): string | null {
  const raw = input.trim().replace(/[\\/]+/g, "\\").replace(/^\\+|\\+$/g, "");
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower === "this pc") return "thispc";
  if (lower === "quick access" || lower === "quick") return "quick";
  if (lower === "recycle bin" || lower === "recycle$recycle.bin") return "recycle";
  if (lower === "network") return "network";

  const parts = raw.split("\\").filter(Boolean);
  let cur = "thispc";
  for (const part of parts) {
    const node = nodes[cur];
    if (!node) return null;
    const kids = node.children ?? [];
    const hit = kids.find((k) => nodes[k]?.name.toLowerCase() === part.toLowerCase());
    if (!hit) {
      // drives may be typed as "C:"
      const drive = kids.find((k) => nodes[k]?.name.toLowerCase().startsWith(part.toLowerCase().replace(":", "")));
      if (drive && part.endsWith(":")) {
        cur = drive;
        continue;
      }
      return null;
    }
    cur = hit;
  }
  return cur;
}

/** Children for the navigation tree. */
export function navChildren(id: string, nodes: Record<string, Node>): string[] {
  const node = nodes[id];
  if (!node) return [];
  if (id === "quick") return node.children ?? [];
  if (id === "thispc") return ["folders", "c", "d", "network"];
  if (node.kind === "dir") return (node.children ?? []).filter((c) => nodes[c]?.kind === "dir");
  return node.children ?? [];
}

export function visibleChildren(id: string, nodes: Record<string, Node>, showHidden: boolean): string[] {
  const node = nodes[id];
  if (!node) return [];
  const kids = (node.children ?? []).map((c) => nodes[c]).filter(Boolean) as Node[];
  const filtered = showHidden ? kids : kids.filter((k) => !k.hidden);
  return filtered.map((k) => k.id);
}
