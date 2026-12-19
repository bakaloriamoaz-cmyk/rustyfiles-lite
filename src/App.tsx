import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as RMouseEvent } from "react";
import {
  displayPath,
  formatSize,
  initialNodes,
  resolvePath,
  typeLabel,
  visibleChildren,
  type Node,
} from "./data/fs";
import type { Clip, CtxMenu, Pane, Snapshot, Tab, Toast, ViewMode } from "./data/model";
import { newTab } from "./data/model";
import { ActionsRow, AddressRow, Desktop, StatusBar, Taskbar, TitleBar, type DropItem } from "./components/chrome";
import { FileList, PreviewPane, Sidebar } from "./components/panes";
import {
  AboutDialog,
  CommandPalette,
  ContextMenu,
  DirectLook,
  PropertiesDialog,
  Toasts,
  type Command,
} from "./components/overlays";
let toastSeq = 0;

export default function App() {
  const [nodes, setNodes] = useState<Record<string, Node>>(() => ({ ...initialNodes }));
  const [tabs, setTabs] = useState<Tab[]>(() => {
    // open where the product shows best: a real folder, details view,
    // with the preview pane already showing a photo
    const t = newTab("pictures");
    t.panes[0].sel = ["pic-amalfi"];
    t.panes[0].anchor = "pic-amalfi";
    return [t];
  });
  const [activeTab, setActiveTab] = useState(0);
  const [closedTabs, setClosedTabs] = useState<Tab[]>([]);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [showHidden, setShowHidden] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" && window.innerWidth > 860);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [menu, setMenu] = useState<CtxMenu | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [aboutTab, setAboutTab] = useState<"about" | "keys">("about");
  const [propsId, setPropsId] = useState<string | null>(null);
  const [lookId, setLookId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [clip, setClip] = useState<Clip | null>(null);
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const undoRef = useRef<Snapshot[]>([]);
  useEffect(() => {
    undoRef.current = undoStack;
  }, [undoStack]);
  const [win, setWin] = useState<"max" | "restored" | "min" | "closed">("max");
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(["quick", "thispc", "folders", "c", "users", "ada", "pictures"])
  );
  const [ram, setRam] = useState(41.2);
  const [cpu, setCpu] = useState(1);
  const [ms, setMs] = useState(12);
  const [focusAddr, setFocusAddr] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);

  const tab = tabs[Math.min(activeTab, tabs.length - 1)];
  const pane: Pane = tab.panes[Math.min(tab.active, tab.panes.length - 1)];
  const location = pane.location;
  const currentNode = nodes[location];

  /* ------------------------------ helpers ------------------------------ */

  const patchTab = useCallback(
    (fn: (t: Tab) => Tab) => setTabs((ts) => ts.map((t, i) => (i === activeTab ? fn(t) : t))),
    [activeTab]
  );
  const patchPane = useCallback(
    (fn: (p: Pane) => Pane) =>
      patchTab((t) => ({ ...t, panes: t.panes.map((p, i) => (i === t.active ? fn(p) : p)) })),
    [patchTab]
  );

  const toast = useCallback((text: string, action?: string, run?: () => void) => {
    const id = ++toastSeq;
    setToasts((ts) => [...ts, { id, text, action, run } as Toast].slice(-3));
    window.setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), action ? 8000 : 4600);
  }, []);

  const snapshot = useCallback(
    (label: string) =>
      setUndoStack((s) => [...s.slice(-14), { label, nodes, location } as Snapshot]),
    [nodes, location]
  );

  const listFor = useCallback(
    (loc: string, sort: { key: string; dir: string }): Node[] => {
      const ids = visibleChildren(loc, nodes, showHidden);
      let list = ids.map((id) => nodes[id]).filter(Boolean) as Node[];
      if (query) {
        const q = query.toLowerCase();
        list = list.filter((n) => n.name.toLowerCase().includes(q));
      }
      const sign = sort.dir === "asc" ? 1 : -1;
      const sizeOf = (n: Node) => (n.kind === "file" ? n.size ?? 0 : folderSizeLocal(n.id, nodes));
      list.sort((a, b) => {
        if ((a.kind === "file") !== (b.kind === "file")) return a.kind === "file" ? 1 : -1;
        let r = 0;
        if (sort.key === "name") r = a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
        else if (sort.key === "size") r = sizeOf(a) - sizeOf(b);
        else if (sort.key === "modified") r = a.modified.localeCompare(b.modified);
        else r = typeLabel(a).localeCompare(typeLabel(b)) || a.name.localeCompare(b.name);
        return r * sign;
      });
      return list;
    },
    [nodes, showHidden, query]
  );

  const entries = listFor(location, pane.sort);

  /* ------------------------------ navigation ------------------------------ */

  const startRef = useRef<number>(performance.now());

  const navigate = useCallback(
    (id: string, paneIndex?: number) => {
      const i = paneIndex ?? tab.active;
      startRef.current = performance.now();
      setQuery("");
      setRenaming(null);
      patchTab((t) => ({
        ...t,
        active: i,
        panes: t.panes.map((p, j) => {
          if (j !== i) return p;
          if (p.location === id) return { ...p, sel: [], anchor: null };
          const history = [...p.history.slice(0, p.hindex + 1), id];
          return { ...p, location: id, history, hindex: history.length - 1, sel: [], anchor: null };
        }),
      }));
    },
    [patchTab, tab.active]
  );

  const goHistory = (delta: number) => {
    startRef.current = performance.now();
    setQuery("");
    patchPane((p) => {
      const h = Math.max(0, Math.min(p.history.length - 1, p.hindex + delta));
      if (h === p.hindex) return p;
      return { ...p, hindex: h, location: p.history[h], sel: [], anchor: null };
    });
  };

  const goUp = () => {
    const parent = currentNode?.parent;
    if (parent) navigate(parent);
  };

  /* ------------------------------ selection & opening ------------------------------ */

  const select = (id: string, e: RMouseEvent, i: number) => {
    const p = tab.panes[i];
    const ids = listFor(p.location, p.sort).map((n) => n.id);
    let sel: string[];
    let anchor = p.anchor;
    if (e.shiftKey && p.anchor) {
      const a = ids.indexOf(p.anchor);
      const b = ids.indexOf(id);
      sel = a >= 0 && b >= 0 ? ids.slice(Math.min(a, b), Math.max(a, b) + 1) : [id];
      anchor = p.anchor;
    } else if (e.ctrlKey || e.metaKey) {
      sel = p.sel.includes(id) ? p.sel.filter((x) => x !== id) : [...p.sel, id];
      anchor = id;
    } else {
      sel = [id];
      anchor = id;
    }
    patchTab((t) => ({
      ...t,
      active: i,
      panes: t.panes.map((pp, j) => (j === i ? { ...pp, sel, anchor } : pp)),
    }));
  };

  const clearSel = (i: number) => {
    patchTab((t) => ({
      ...t,
      active: i,
      panes: t.panes.map((pp, j) => (j === i && pp.sel.length ? { ...pp, sel: [], anchor: null } : pp)),
    }));
  };

  const open = (id: string, i: number) => {
    const n = nodes[id];
    if (!n) return;
    if (n.link === "This PC") {
      navigate("thispc", i);
      return;
    }
    if (n.kind !== "file") {
      navigate(id, i);
      return;
    }
    patchTab((t) => ({ ...t, active: i, panes: t.panes.map((p, j) => (j === i ? { ...p, sel: [id], anchor: id } : p)) }));
    setLookId(id);
  };

  /* ------------------------------ file operations ------------------------------ */

  const uniqueName = (base: string, parent: string, map: Record<string, Node>) => {
    const names = new Set((map[parent]?.children ?? []).map((c) => map[c]?.name.toLowerCase()));
    if (!names.has(base.toLowerCase())) return base;
    const dot = base.lastIndexOf(".");
    const stem = dot > 0 ? base.slice(0, dot) : base;
    const ext = dot > 0 ? base.slice(dot) : "";
    let n = 2;
    while (names.has(`${stem} (${n})${ext}`.toLowerCase())) n++;
    return `${stem} (${n})${ext}`;
  };

  const removeDeep = (id: string, map: Record<string, Node>) => {
    const node = map[id];
    if (!node) return;
    for (const c of node.children ?? []) removeDeep(c, map);
    delete map[id];
  };

  const cloneTree = (src: Node, map: Record<string, Node>, parent: string, taken: Set<string>): string => {
    const nid = `${src.id}~${Math.random().toString(36).slice(2, 8)}`;
    let name = src.name;
    if (taken.has(name.toLowerCase())) {
      const dot = name.lastIndexOf(".");
      const stem = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot) : "";
      let n = 2;
      while (taken.has(`${stem} - Copy${n > 2 ? ` (${n})` : ""}${ext}`.toLowerCase())) n++;
      name = n === 2 ? `${stem} - Copy${ext}` : `${stem} - Copy (${n})${ext}`;
    }
    taken.add(name.toLowerCase());
    map[nid] = { ...src, id: nid, name, parent, bin: false, origin: undefined, children: src.children ? [] : undefined };
    if (src.children) {
      for (const c of src.children) {
        const child = map[c];
        if (!child) continue;
        map[nid].children!.push(cloneTree(child, map, nid, taken));
      }
    }
    return nid;
  };

  const createItem = (kind: "folder" | "txt" | "png") => {
    if (currentNode?.kind !== "dir") {
      toast("You can't create new items in this location.");
      return;
    }
    snapshot("New item");
    const base = kind === "folder" ? "New folder" : kind === "txt" ? "New Text Document.txt" : "New Bitmap Image.bmp";
    const name = uniqueName(base, location, nodes);
    const id = `n${Date.now().toString(36)}`;
    const now = new Date().toISOString().slice(0, 16);
    setNodes((ns) => ({
      ...ns,
      [id]: {
        id,
        name,
        kind: kind === "folder" ? "dir" : "file",
        parent: location,
        children: kind === "folder" ? [] : undefined,
        ext: kind === "folder" ? "" : kind === "txt" ? "txt" : "bmp",
        size: 0,
        modified: now,
        content: kind === "txt" ? "" : undefined,
      } as Node,
      [location]: { ...ns[location], children: [...(ns[location].children ?? []), id] },
    }));
    setRenaming(id);
    patchPane((p) => ({ ...p, sel: [id], anchor: id }));
  };

  const commitRename = (id: string, raw: string) => {
    setRenaming(null);
    const name = raw.trim().replace(/[\\/:*?"<>|]/g, "");
    if (!name || name === nodes[id]?.name) return;
    snapshot("Rename");
    setNodes((ns) => ({ ...ns, [id]: { ...ns[id], name } }));
    toast(`Renamed to “${name}”`);
  };

  const removeSelection = (i = tab.active) => {
    const p = tab.panes[i];
    const sel = p.sel;
    if (!sel.length) return;
    const permanent = p.location === "recycle";
    snapshot(permanent ? "Permanently delete" : "Delete");
    setNodes((ns) => {
      const map = { ...ns };
      if (permanent) {
        for (const id of sel) {
          const parent = map[id]?.parent;
          if (parent && map[parent]?.children)
            map[parent] = { ...map[parent], children: map[parent].children!.filter((c) => c !== id) };
          removeDeep(id, map);
        }
      } else {
        const bin = [...(map.recycle?.children ?? [])];
        for (const id of sel) {
          const node = map[id];
          if (!node || node.bin) continue;
          const origin = node.parent;
          if (origin && map[origin]?.children)
            map[origin] = { ...map[origin], children: map[origin].children!.filter((c) => c !== id) };
          map[id] = { ...node, parent: "recycle", bin: true, origin: node.parent ?? undefined };
          bin.push(id);
        }
        map.recycle = { ...map.recycle, children: bin } as Node;
      }
      return map;
    });
    patchTab((t) => ({
      ...t,
      panes: t.panes.map((pp, j) => (j === i ? { ...pp, sel: [], anchor: null } : pp)),
    }));
    const label = permanent
      ? `${sel.length} item${sel.length > 1 ? "s" : ""} deleted permanently`
      : `${sel.length} item${sel.length > 1 ? "s" : ""} moved to the Recycle Bin`;
    toast(label, "Undo", () => doUndo());
  };

  const restoreSelection = () => {
    const sel = pane.sel;
    if (!sel.length || location !== "recycle") return;
    snapshot("Restore");
    setNodes((ns) => {
      const map = { ...ns };
      for (const id of sel) {
        const node = map[id];
        if (!node) continue;
        const target = node.origin && map[node.origin] ? node.origin : "ada";
        map[target] = { ...map[target], children: [...(map[target].children ?? []), id] };
        map[id] = { ...node, parent: target, bin: false, origin: undefined };
      }
      map.recycle = { ...map.recycle, children: (map.recycle?.children ?? []).filter((c) => !sel.includes(c)) } as Node;
      return map;
    });
    patchPane((p) => ({ ...p, sel: [], anchor: null }));
    toast(`Restored ${sel.length} item${sel.length > 1 ? "s" : ""} to their original folders`, "Undo", () => doUndo());
  };

  const emptyBin = () => {
    const ids = nodes.recycle?.children ?? [];
    if (!ids.length) {
      toast("The Recycle Bin is already empty.");
      return;
    }
    snapshot("Empty Recycle Bin");
    setNodes((ns) => {
      const map = { ...ns };
      for (const id of ids) removeDeep(id, map);
      map.recycle = { ...map.recycle, children: [] } as Node;
      return map;
    });
    toast(`Emptied ${ids.length} item${ids.length > 1 ? "s" : ""} from the Recycle Bin`, "Undo", () => doUndo());
  };

  const doUndo = () => {
    // read from the ref: toasts created a render earlier must still see the
    // stack as it is now, not as it was when the toast was raised
    const stack = undoRef.current;
    if (!stack.length) return;
    const last = stack[stack.length - 1];
    setNodes(last.nodes);
    setUndoStack(stack.slice(0, -1));
    toast(`Undid: ${last.label}`);
  };

  const copySel = (mode: "cut" | "copy") => {
    const sel = pane.sel;
    if (!sel.length) return;
    if (location === "recycle") {
      toast("You can't copy items out of the Recycle Bin.");
      return;
    }
    setClip({ mode, ids: sel, from: location });
    toast(`${sel.length} item${sel.length > 1 ? "s" : ""} ${mode === "cut" ? "cut" : "copied"} to the clipboard`);
  };

  const paste = () => {
    if (!clip) {
      toast("The clipboard is empty — copy or cut something first.");
      return;
    }
    if (currentNode?.kind !== "dir") {
      toast("You can't paste items into this location.");
      return;
    }
    if (clip.mode === "cut" && clip.from === location) {
      toast("You can't paste into the same folder.");
      return;
    }
    const snapshotClip = clip;
    snapshot(snapshotClip.mode === "cut" ? "Move" : "Copy");
    setNodes((ns) => {
      const map = { ...ns };
      const taken = new Set((map[location]?.children ?? []).map((c) => map[c]?.name.toLowerCase() ?? ""));
      const added: string[] = [];
      for (const id of snapshotClip.ids) {
        const src = map[id];
        if (!src) continue;
        if (snapshotClip.mode === "copy") {
          added.push(cloneTree(src, map, location, taken));
        } else {
          const origin = src.parent;
          if (origin && map[origin]?.children)
            map[origin] = { ...map[origin], children: map[origin].children!.filter((c) => c !== id) };
          let name = src.name;
          if (taken.has(name.toLowerCase())) {
            const dot = name.lastIndexOf(".");
            const stem = dot > 0 ? name.slice(0, dot) : name;
            const ext = dot > 0 ? name.slice(dot) : "";
            let n = 2;
            while (taken.has(`${stem} (${n})${ext}`.toLowerCase())) n++;
            name = `${stem} (${n})${ext}`;
          }
          taken.add(name.toLowerCase());
          map[id] = { ...src, parent: location, name, bin: false };
          added.push(id);
        }
      }
      map[location] = { ...map[location], children: [...(map[location].children ?? []), ...added] };
      return map;
    });
    if (snapshotClip.mode === "cut") setClip(null);
    toast(
      `${snapshotClip.ids.length} item${snapshotClip.ids.length > 1 ? "s" : ""} ${
        snapshotClip.mode === "cut" ? "moved" : "copied"
      } to ${nodes[location]?.name ?? "this folder"}`,
      "Undo",
      () => doUndo()
    );
  };

  /* ------------------------------ command dispatcher ------------------------------ */

  const toggle = (what: string) => {
    if (what === "preview") patchTab((t) => ({ ...t, preview: !t.preview }));
    if (what === "sidebar") setSidebarOpen((v) => !v);
    if (what === "dual")
      patchTab((t) =>
        t.dual
          ? { ...t, dual: false, active: 0, panes: t.panes.slice(0, 1) }
          : { ...t, dual: true, panes: [...t.panes, { ...t.panes[0], sel: [], anchor: null }] }
      );
    if (what === "hidden") setShowHidden((v) => !v);
    if (what === "theme") setTheme((v) => (v === "light" ? "dark" : "light"));
  };

  const setView = (v: ViewMode) => patchTab((t) => ({ ...t, view: v }));

  const doSort = (key: string) =>
    patchPane((p) => ({
      ...p,
      sort: { key: key as never, dir: p.sort.key === key && p.sort.dir === "asc" ? "desc" : "asc" },
    }));

  const selectedNode = pane.sel[0] ? nodes[pane.sel[0]] : null;

  const onCmd = (cmd: string) => {
    const [head, arg] = cmd.split(":");
    switch (cmd) {
      case "new:folder":
        return createItem("folder");
      case "new:txt":
        return createItem("txt");
      case "new:png":
        return createItem("png");
      case "cut":
        return copySel("cut");
      case "copy":
        return copySel("copy");
      case "paste":
        return paste();
      case "rename":
        if (pane.sel[0]) setRenaming(pane.sel[0]);
        else toast("Select an item to rename, or press F2.");
        return;
      case "delete":
        return pane.sel.length ? removeSelection() : toast("Select an item to delete.");
      case "props":
        return setPropsId(pane.sel[0] ?? location);
      case "undo":
        return doUndo();
      case "palette":
        return setPaletteOpen(true);
      case "about":
        setAboutTab("about");
        return setAboutOpen(true);
      case "about:keys":
        setAboutTab("keys");
        return setAboutOpen(true);
      case "github":
        return window.open("https://github.com/gelenmedya/rustyfiles", "_blank", "noopener");
      default:
        break;
    }
    if (head === "view") return setView(arg as ViewMode);
    if (head === "sort") return doSort(arg);
    if (head === "toggle") return toggle(arg);
  };

  /* ------------------------------ context menus ------------------------------ */

  const openMenu = (e: RMouseEvent, target: string | null, area: CtxMenu["area"]) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, target, area });
  };

  const menuItems = (): DropItem[] => {
    if (!menu) return [];
    const id = menu.target;
    const inBin = location === "recycle";
    const canPin = id && !["quick", "thispc", "folders", "recycle", "network", "c", "d"].includes(id);

    if (menu.area === "nav") {
      const pinned = (nodes.quick?.children ?? []).includes(id ?? "");
      return [
        { label: "Open", icon: "arrowR", onClick: () => id && navigate(id) },
        { label: "Open in new tab", icon: "newwin", onClick: () => id && openNewTab(id) },
        { sep: true },
        { label: pinned ? "Unpin from Quick access" : "Pin to Quick access", icon: "pin", onClick: () => togglePin(id!) },
        { sep: true },
        { label: "Properties", icon: "info", onClick: () => setPropsId(id!) },
      ];
    }

    if (menu.area === "bg") {
      return [
        { label: "New folder", icon: "folderPlus", onClick: () => createItem("folder") },
        { label: "New text document", icon: "filePlus", onClick: () => createItem("txt") },
        { sep: true },
        { label: "Paste", icon: "paste", disabled: !clip, onClick: paste },
        { label: "Select all", icon: "check", onClick: () => selectAll() },
        { sep: true },
        { label: "Refresh", icon: "refresh", onClick: () => setRefreshTick((t) => t + 1) },
        { label: inBin ? "Empty Recycle Bin" : "Properties", icon: inBin ? "bin" : "info", onClick: () => (inBin ? emptyBin() : setPropsId(location)) },
      ];
    }

    const node = id ? nodes[id] : null;
    if (!node) return [];
    const isFile = node.kind === "file";
    const items: DropItem[] = [
      { label: isFile ? "Open with DirectLook" : "Open", icon: isFile ? "eye" : "arrowR", onClick: () => open(node.id, tab.active) },
      { label: "Open in new tab", icon: "newwin", disabled: isFile, onClick: () => openNewTab(node.id) },
      { sep: true },
      { label: "Cut", icon: "cut", onClick: () => copySel("cut") },
      { label: "Copy", icon: "copy", onClick: () => copySel("copy") },
      { label: "Paste", icon: "paste", disabled: !clip, onClick: paste },
      { sep: true },
      { label: "Rename", icon: "pencil", onClick: () => setRenaming(node.id) },
      {
        label: inBin ? "Delete permanently" : "Delete",
        icon: "bin",
        onClick: () => (inBin ? removeSelection() : removeSelection()),
      },
      { sep: true },
    ];
    if (inBin) {
      items.push({ label: "Restore", icon: "restore", onClick: restoreSelection });
    } else if (canPin) {
      items.push({
        label: (nodes.quick?.children ?? []).includes(node.id) ? "Unpin from Quick access" : "Pin to Quick access",
        icon: "pin",
        onClick: () => togglePin(node.id),
      });
    }
    items.push({ sep: true }, { label: "Properties", icon: "info", onClick: () => setPropsId(node.id) });
    return items;
  };

  const togglePin = (id: string) => {
    const quick = nodes.quick;
    if (!quick) return;
    const has = (quick.children ?? []).includes(id);
    setNodes((ns) => ({
      ...ns,
      quick: { ...ns.quick, children: has ? (quick.children ?? []).filter((c) => c !== id) : [...(quick.children ?? []), id] },
    }));
    toast(has ? `Unpinned ${nodes[id]?.name} from Quick access` : `Pinned ${nodes[id]?.name} to Quick access`);
  };

  const openNewTab = (id: string) => {
    setTabs((ts) => [...ts, newTab(id)]);
    setActiveTab(tabs.length);
    setQuery("");
  };

  const closeTab = (i: number) => {
    if (tabs.length === 1) {
      setClosedTabs([tabs[0]]);
      setWin("closed");
      return;
    }
    setClosedTabs((ct) => [...ct, tabs[i]]);
    const next = tabs.filter((_, j) => j !== i);
    setTabs(next);
    setActiveTab((a) => Math.max(0, a >= i ? a - 1 : a));
  };

  const selectAll = () => patchPane((p) => ({ ...p, sel: entries.map((e) => e.id) }));

  /* ------------------------------ keyboard ------------------------------ */

  const keyHandler = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null;
    const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();

    if (e.key === "F1" || (mod && e.shiftKey && key === "p")) {
      e.preventDefault();
      setPaletteOpen(true);
      return;
    }
    if (mod && !e.shiftKey && key === "l") {
      e.preventDefault();
      setFocusAddr((n) => n + 1);
      return;
    }
    if (e.altKey && key === "d") {
      e.preventDefault();
      setFocusAddr((n) => n + 1);
      return;
    }
    if (mod && !e.shiftKey && key === "f") {
      e.preventDefault();
      document.querySelector<HTMLInputElement>("[data-search]")?.focus();
      return;
    }
    if (e.key === "Escape") {
      if (paletteOpen) setPaletteOpen(false);
      else if (aboutOpen) setAboutOpen(false);
      else if (propsId) setPropsId(null);
      else if (lookId) setLookId(null);
      else if (menu) setMenu(null);
      else if (query) setQuery("");
      return;
    }
    if (typing) return;

    if (e.key === " ") {
      if (lookId) return;
      if (pane.sel[0]) {
        e.preventDefault();
        setLookId(pane.sel[0]);
      }
      return;
    }
    if (mod && e.shiftKey && key === "t") {
      e.preventDefault();
      const last = closedTabs[closedTabs.length - 1];
      if (last) {
        setTabs((ts) => [...ts, last]);
        setActiveTab(tabs.length);
        setClosedTabs((ct) => ct.slice(0, -1));
      }
      return;
    }
    if (mod && !e.shiftKey && key === "t") {
      e.preventDefault();
      setTabs((ts) => [...ts, newTab("thispc")]);
      setActiveTab(tabs.length);
      setQuery("");
      return;
    }
    if (mod && !e.shiftKey && key === "w") {
      e.preventDefault();
      closeTab(activeTab);
      return;
    }
    if (mod && e.shiftKey && ["1", "2", "3", "4"].includes(e.key)) {
      e.preventDefault();
      setView((["details", "grid", "list", "cards"] as ViewMode[])[Number(e.key) - 1]);
      return;
    }
    if (mod && e.shiftKey && key === "d") {
      e.preventDefault();
      toggle("dual");
      return;
    }
    if (mod && e.shiftKey && key === "n") {
      e.preventDefault();
      createItem("folder");
      return;
    }
    if (mod && key === "h") {
      e.preventDefault();
      toggle("hidden");
      return;
    }
    if (mod && key === "a") {
      e.preventDefault();
      selectAll();
      return;
    }
    if (mod && key === "z") {
      e.preventDefault();
      doUndo();
      return;
    }
    if (mod && key === "c") {
      e.preventDefault();
      copySel("copy");
      return;
    }
    if (mod && key === "x") {
      e.preventDefault();
      copySel("cut");
      return;
    }
    if (mod && key === "v") {
      e.preventDefault();
      paste();
      return;
    }
    if (e.key === "F2") {
      e.preventDefault();
      if (pane.sel[0]) setRenaming(pane.sel[0]);
      return;
    }
    if (e.key === "F5") {
      e.preventDefault();
      setRefreshTick((t) => t + 1);
      return;
    }
    if (e.key === "F6") {
      e.preventDefault();
      if (tab.dual) patchTab((t) => ({ ...t, active: t.active === 0 ? 1 : 0 }));
      return;
    }
    if (e.key === "Delete") {
      e.preventDefault();
      pane.sel.length ? removeSelection() : toast("Select an item to delete.");
      return;
    }
    if (e.key === "Enter") {
      if (pane.sel[0]) open(pane.sel[0], tab.active);
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      goUp();
      return;
    }
    if (e.altKey && e.key === "ArrowLeft") {
      e.preventDefault();
      goHistory(-1);
      return;
    }
    if (e.altKey && e.key === "ArrowRight") {
      e.preventDefault();
      goHistory(1);
      return;
    }
    if (e.altKey && e.key === "ArrowUp") {
      e.preventDefault();
      goUp();
      return;
    }
    if (e.altKey && key === "p") {
      e.preventDefault();
      toggle("preview");
      return;
    }
    if (e.altKey && e.key === "Enter") {
      e.preventDefault();
      setPropsId(pane.sel[0] ?? location);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) && entries.length) {
      e.preventDefault();
      const ids = entries.map((n) => n.id);
      const cur = pane.sel[0] ? ids.indexOf(pane.sel[0]) : -1;
      let next = cur;
      if (e.key === "ArrowDown") next = Math.min(ids.length - 1, cur + 1);
      if (e.key === "ArrowUp") next = Math.max(0, cur <= 0 ? 0 : cur - 1);
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = ids.length - 1;
      if (next >= 0 && ids[next]) patchPane((p) => ({ ...p, sel: [ids[next]], anchor: ids[next] }));
    }
  };

  const handlerRef = useRef(keyHandler);
  useEffect(() => {
    handlerRef.current = keyHandler;
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => handlerRef.current(e);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  /* ------------------------------ signals ------------------------------ */

  useLayoutEffect(() => {
    setMs(Math.max(1, Math.round(performance.now() - startRef.current)));
  }, [location, refreshTick, activeTab]);

  useEffect(() => {
    const t = window.setInterval(() => {
      const base = 36.5 + Math.min(entries.length, 400) * 0.014;
      setRam(base + Math.random() * 4.4);
      setCpu(Math.random() < 0.62 ? 0 : 1 + Math.floor(Math.random() * 3));
    }, 1600);
    return () => window.clearInterval(t);
  }, [location, entries.length]);

  useEffect(() => {
    const h = (e: Event) => navigate((e as CustomEvent<string>).detail);
    window.addEventListener("rf:goto", h);
    return () => window.removeEventListener("rf:goto", h);
  }, [navigate]);

  /* the real Windows 10 program ships with this page */
  useEffect(() => {
    const t = window.setTimeout(() => {
      toast(
        "Windows 10 build ready — rustyfiles-lite.hta (89 KB). Double-click it: no installer, no runtime.",
        "Download",
        () => {
          const a = document.createElement("a");
          a.href = "rustyfiles-lite.hta";
          a.download = "rustyfiles-lite.hta";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      );
    }, 1400);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (propsId && !nodes[propsId]) setPropsId(null);
    if (lookId && !nodes[lookId]) setLookId(null);
  }, [nodes, propsId, lookId]);

  /* ------------------------------ derived ------------------------------ */

  const selSize = useMemo(
    () => formatSize(pane.sel.reduce((sum, id) => sum + (nodes[id]?.kind === "dir" ? folderSizeLocal(id, nodes) : nodes[id]?.size ?? 0), 0)),
    [pane.sel, nodes]
  );

  const commands: Command[] = [
    { label: "New folder", icon: "folderPlus", keys: "Ctrl+Shift+N", run: () => createItem("folder") },
    { label: "New text document", icon: "filePlus", run: () => createItem("txt") },
    { label: "Toggle preview pane", icon: "eye", keys: "Alt+P", run: () => toggle("preview") },
    { label: "Toggle dual pane", icon: "pane", keys: "Ctrl+Shift+D", run: () => toggle("dual") },
    { label: "Show hidden items", icon: "eyeOff", keys: "Ctrl+H", run: () => toggle("hidden") },
    { label: "Switch light / dark theme", icon: "moon", run: () => toggle("theme") },
    { label: "Details view", icon: "details", keys: "Ctrl+Shift+1", run: () => setView("details") },
    { label: "Grid view", icon: "grid", keys: "Ctrl+Shift+2", run: () => setView("grid") },
    { label: "List view", icon: "list", keys: "Ctrl+Shift+3", run: () => setView("list") },
    { label: "Cards view", icon: "cards", keys: "Ctrl+Shift+4", run: () => setView("cards") },
    { label: "Sort by size", icon: "sortD", run: () => doSort("size") },
    { label: "Select all", icon: "check", keys: "Ctrl+A", run: () => selectAll() },
    { label: "Empty Recycle Bin", icon: "bin", run: emptyBin },
    { label: "About rustyfiles-lite", icon: "info", keys: "F1", run: () => setAboutOpen(true) },
    { label: "Open the GitHub repository", icon: "newwin", run: () => window.open("https://github.com/gelenmedya/rustyfiles", "_blank", "noopener") },
    { label: "Minimize the window", icon: "winMin", run: () => setWin("min") },
    { label: "Close the window", icon: "close", run: () => setWin("closed") },
  ];

  const lookNode = lookId ? nodes[lookId] : null;
  const propsNode = propsId ? nodes[propsId] : null;
  const visible = win === "closed" || win === "min";

  const paneColumn = (p: Pane, i: number) => (
    <div
      key={i}
      className="flex-1 min-w-0 flex-col"
      style={{ display: "flex", borderLeft: i > 0 ? "1px solid var(--line)" : undefined }}
    >
      {tab.dual ? (
        <div
          className="h-[26px] shrink-0 flex items-center gap-2 px-2 border-b hair cursor-default"
          style={{
            background: i === tab.active ? "var(--surface)" : "var(--surface-2)",
            boxShadow: i === tab.active ? "inset 0 -2px 0 var(--accent)" : undefined,
          }}
          onClick={() => patchTab((t) => ({ ...t, active: i }))}
          title={displayPath(p.location, nodes)}
        >
          <span className="mono text-[10.5px] text-[var(--text-3)]">{i === 0 ? "L" : "R"}</span>
          <span className="mono text-[11.5px] truncate">{displayPath(p.location, nodes)}</span>
          <span className="ml-auto mono text-[11px] text-[var(--text-2)]">{listFor(p.location, p.sort).length}</span>
        </div>
      ) : null}
      <div className="flex-1 min-h-0 min-w-0">
        <FileList
          entries={listFor(p.location, p.sort)}
          nodes={nodes}
          view={tab.view}
          sort={p.sort}
          sel={p.sel}
          clip={clip}
          location={p.location}
          query={i === tab.active ? query : ""}
          renaming={i === tab.active ? renaming : null}
          onSort={(k) => {
            patchTab((t) => ({ ...t, active: i, panes: t.panes.map((pp, j) => (j === i ? { ...pp, sort: { key: k as never, dir: pp.sort.key === k && pp.sort.dir === "asc" ? "desc" : "asc" } } : pp)) }));
          }}
          onSelect={(id, e) => select(id, e, i)}
          onOpen={(id) => open(id, i)}
          onContext={(e, id) => openMenu(e, id, "row")}
          onRenameCommit={commitRename}
          onRenameCancel={() => setRenaming(null)}
          onEmptyAction={(kind) => {
            if (kind === "net") {
              toast("Network discovery is on — looking for devices…");
              window.setTimeout(() => toast("No devices were found on this network."), 1400);
            } else {
              setRefreshTick((t) => t + 1);
            }
          }}
          listRef={useListRef(i)}
        />
      </div>
    </div>
  );

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${theme === "dark" ? "dark" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Desktop
        visible={visible}
        closed={win === "closed"}
        onOpen={() => setWin("max")}
        onRecycle={() => {
          setWin("max");
          navigate("recycle");
        }}
        onAbout={() => {
          setWin("max");
          setAboutOpen(true);
        }}
      />

      {win !== "closed" && win !== "min" ? (
        <div
          className={
            win === "max"
              ? "absolute inset-x-0 top-0 bottom-10 flex flex-col overflow-hidden bg-[var(--surface)]"
              : "absolute left-[7%] right-[7%] top-[5%] bottom-[16%] flex flex-col overflow-hidden bg-[var(--surface)] border border-[var(--line-strong)] shadow-[var(--shadow)]"
          }
        >
          <TitleBar
            tabs={tabs}
            active={activeTab}
            nodes={nodes}
            ram={ram}
            maximized={win === "max"}
            onSelect={(i) => {
              setActiveTab(i);
              setQuery("");
            }}
            onCloseTab={closeTab}
            onNewTab={() => {
              setTabs((ts) => [...ts, newTab("thispc")]);
              setActiveTab(tabs.length);
              setQuery("");
            }}
            onMinimize={() => setWin("min")}
            onMaximize={() => setWin((w) => (w === "max" ? "restored" : "max"))}
            onCloseWindow={() => setWin("closed")}
          />

          <AddressRow
            nodes={nodes}
            location={location}
            canBack={pane.hindex > 0}
            canFwd={pane.hindex < pane.history.length - 1}
            canUp={!!currentNode?.parent}
            query={query}
            focusAddr={focusAddr}
            onBack={() => goHistory(-1)}
            onFwd={() => goHistory(1)}
            onUp={goUp}
            onRefresh={() => setRefreshTick((t) => t + 1)}
            onNav={(id) => navigate(id)}
            onQuery={setQuery}
            onSearchSubmit={() => {
              if (query) toast(`Searching every subfolder of ${currentNode?.name} for “${query}”…`);
            }}
            onAddrSubmit={submitAddress}
          />

          <ActionsRow
            view={tab.view}
            sort={pane.sort}
            preview={tab.preview}
            hidden={showHidden}
            dual={tab.dual}
            sidebar={sidebarOpen}
            theme={theme}
            canUndo={undoStack.length > 0}
            undoLabel={undoStack.length ? undoStack[undoStack.length - 1].label : "Nothing to undo"}
            onCmd={onCmd}
          />

          <div className="flex-1 flex min-h-0 relative" onContextMenu={(e) => e.preventDefault()}>
            <Sidebar
              nodes={nodes}
              active={location}
              expanded={expanded}
              show={sidebarOpen}
              onToggleExpand={(id) =>
                setExpanded((s) => {
                  const n = new Set(s);
                  n.has(id) ? n.delete(id) : n.add(id);
                  return n;
                })
              }
              onNav={(id) => navigate(id)}
              onContext={(e, id) => openMenu(e, id, "nav")}
            />

            <div
              className="flex-1 min-w-0 flex-col"
              style={{ display: "flex" }}
              onPointerDown={(e) => {
                const el = e.target as HTMLElement;
                if (!el.closest("[data-id]") && !el.closest("button")) clearSel(tab.active);
              }}
            >
              <div className="flex-1 min-h-0 flex">
                {tab.panes.map((p, i) => paneColumn(p, i))}
              </div>
            </div>

            {tab.preview ? (
              <PreviewPane
                node={selectedNode}
                nodes={nodes}
                show
                onClose={() => patchTab((t) => ({ ...t, preview: false }))}
                onLook={() => selectedNode && setLookId(selectedNode.id)}
              />
            ) : null}
          </div>

          <StatusBar
            total={entries.length}
            selCount={pane.sel.length}
            selSize={selSize}
            ram={ram}
            cpu={cpu}
            ms={ms}
            location={location}
            nodes={nodes}
          />

          {menu ? <ContextMenu menu={menu} items={menuItems()} onClose={() => setMenu(null)} /> : null}
          {paletteOpen ? <CommandPalette nodes={nodes} commands={commands} onClose={() => setPaletteOpen(false)} /> : null}
          {propsNode ? <PropertiesDialog node={propsNode} nodes={nodes} onClose={() => setPropsId(null)} /> : null}
          {aboutOpen ? (
            <AboutDialog initialTab={aboutTab} onClose={() => setAboutOpen(false)} onToast={(t) => toast(t)} />
          ) : null}
          {lookNode ? (
            <DirectLook
              node={lookNode}
              nodes={nodes}
              onClose={() => setLookId(null)}
              onPrev={() => stepLook(-1)}
              onNext={() => stepLook(1)}
            />
          ) : null}
          <Toasts
            toasts={toasts}
            onDismiss={(id) => setToasts((ts) => ts.filter((t) => t.id !== id))}
            onAction={(t) => {
              setToasts((ts) => ts.filter((x) => x.id !== t.id));
              (t as Toast & { run?: () => void }).run?.();
            }}
          />
        </div>
      ) : null}

      <Taskbar running={win !== "closed"} focused={win === "max" || win === "restored"} onToggle={() => setWin((w) => (w === "max" || w === "restored" ? "min" : "max"))} />
    </div>
  );

  /* ------------------------------ local functions ------------------------------ */

  function submitAddress(value: string) {
    const id = resolvePath(value, nodes);
    if (id) navigate(id);
    else toast(`Windows cannot find “${value}”. Check the spelling and try again.`);
  }

  function stepLook(delta: number) {
    if (!lookId) return;
    const ids = entries.map((n) => n.id);
    const i = ids.indexOf(lookId);
    if (i < 0) return;
    const next = ids[(i + delta + ids.length) % ids.length];
    if (next) setLookId(next);
  }
}

function folderSizeLocal(id: string, map: Record<string, Node>): number {
  const node = map[id];
  if (!node) return 0;
  if (node.kind === "file") return node.size ?? 0;
  if (node.kind === "virtual") return 0;
  return (node.children ?? []).reduce((sum, cid) => sum + folderSizeLocal(cid, map), 0);
}

const listRefs = new Map<number, { current: HTMLDivElement | null }>();
function useListRef(index: number): React.RefObject<HTMLDivElement | null> {
  if (!listRefs.has(index)) listRefs.set(index, { current: null });
  return listRefs.get(index)!;
}
