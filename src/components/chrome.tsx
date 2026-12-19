import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { displayPath, typeLabel, type Node } from "../data/fs";
import type { Sort, Tab, ViewMode } from "../data/model";
import { Brand, EntryIcon, Ic, WinLogo } from "./icons";

/* ========================= DROPDOWN ========================= */

export interface DropItem {
  label?: string;
  icon?: string;
  checked?: boolean;
  disabled?: boolean;
  sep?: boolean;
  onClick?: () => void;
}

export function Dropdown({
  icon,
  label,
  items,
  align = "left",
  title,
  className = "",
}: {
  icon: string;
  label?: string;
  items: DropItem[];
  align?: "left" | "right";
  title?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as HTMLElement)) setOpen(false);
    };
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", h);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("pointerdown", h);
      document.removeEventListener("keydown", k);
    };
  }, [open]);

  const toggleMenu = () => {
    const r = wrap.current?.getBoundingClientRect();
    if (r) {
      const width = 218;
      const left = align === "right" ? r.right - width : r.left;
      setPos({
        left: Math.max(4, Math.min(left, window.innerWidth - width - 4)),
        top: Math.min(r.bottom + 2, Math.max(4, window.innerHeight - 60)),
      });
    }
    setOpen((v) => !v);
  };

  return (
    <div ref={wrap} className={`relative ${className}`}>
      <button
        className={`cmd ${open ? "bg-[var(--hover)]" : ""}`}
        title={title}
        onClick={toggleMenu}
        aria-expanded={open}
      >
        <Ic name={icon} size={15} />
        {label ? <span>{label}</span> : null}
        {label ? <Ic name="chevD" size={9} strokeWidth={2} className="text-[var(--text-2)]" /> : null}
      </button>
      {open ? (
        <div
          className="z-[70] w-[218px] p-[3px] pop border border-[var(--line-strong)] shadow-[var(--shadow)]"
          style={{ position: "fixed", left: pos.left, top: pos.top, background: "var(--menu)" }}
        >
          {items.map((it, i) =>
            it.sep ? (
              <div key={i} className="menu-sep" />
            ) : (
              <button
                key={i}
                className="menu-item"
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onClick?.();
                }}
              >
                <span className="w-[16px] flex justify-center text-[var(--text-2)]">
                  {it.icon ? <Ic name={it.icon} size={15} /> : null}
                </span>
                <span className="flex-1 truncate">{it.label}</span>
                {it.checked ? (
                  <Ic name="check" size={13} strokeWidth={1.8} className="text-[var(--accent)]" />
                ) : null}
              </button>
            )
          )}
        </div>
      ) : null}
    </div>
  );
}

/* ========================= TITLE BAR ========================= */

export function TitleBar({
  tabs,
  active,
  nodes,
  ram,
  onSelect,
  onCloseTab,
  onNewTab,
  onMinimize,
  onMaximize,
  onCloseWindow,
  maximized,
}: {
  tabs: Tab[];
  active: number;
  nodes: Record<string, Node>;
  ram: number;
  onSelect: (i: number) => void;
  onCloseTab: (i: number) => void;
  onNewTab: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
  onCloseWindow: () => void;
  maximized: boolean;
}) {
  const pct = Math.min(100, (ram / 2048) * 100);
  return (
    <div className="h-[34px] flex items-stretch chrome border-b hair shrink-0 select-none">
      <div className="flex items-center pl-2 pr-1 gap-1.5 shrink-0">
        <Brand size={16} />
        <span className="text-[12px] font-semibold tracking-tight pr-1 hidden sm:inline">rustyfiles-lite</span>
      </div>

      <div className="flex items-stretch flex-1 min-w-0 overflow-x-auto no-sb">
        {tabs.map((tab, i) => {
          const loc = nodes[tab.panes[0]?.location];
          return (
            <div
              key={tab.id}
              className={`tab ${i === active ? "active" : ""}`}
              onClick={() => onSelect(i)}
              onAuxClick={(e) => {
                if (e.button === 1) onCloseTab(i);
              }}
              title={loc ? displayPath(tab.panes[0].location, nodes) : ""}
            >
              <EntryIcon node={loc} size={14} />
              <span className="truncate flex-1">{loc?.name ?? "New tab"}</span>
              <span
                className="w-[16px] h-[16px] inline-flex items-center justify-center rounded-[2px] hover:bg-[var(--press)]"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(i);
                }}
                title="Close tab (Ctrl+W)"
              >
                <Ic name="close" size={9} strokeWidth={1.8} />
              </span>
            </div>
          );
        })}
        <button
          className="w-[30px] flex items-center justify-center hover:bg-[var(--hover)] text-[var(--text-2)]"
          onClick={onNewTab}
          title="New tab (Ctrl+T)"
        >
          <Ic name="plus" size={13} />
        </button>
      </div>

      {/* live memory meter — the whole point of this build */}
      <div
        className="hidden md:flex items-center gap-2 px-3 border-l hair shrink-0"
        title="Private working set of this process, sampled every 1.6 s. Ceiling for this build: 2048 MB."
      >
        <span className="text-[10.5px] uppercase tracking-[0.09em] text-[var(--text-2)]">RAM</span>
        <span className="mono text-[11.5px] font-medium" style={{ color: "var(--accent-2)" }}>
          {ram.toFixed(1)} MB
        </span>
        <div className="w-[72px] h-[5px] bg-[var(--press)] overflow-hidden">
          <div className="h-full meter-fill" style={{ width: `${Math.max(pct, 0.6)}%`, background: "var(--accent)" }} />
        </div>
        <span className="mono text-[11px] text-[var(--text-2)]">/ 2048 MB</span>
      </div>

      <div className="flex items-stretch shrink-0 border-l hair">
        <button className="caption" onClick={onMinimize} title="Minimize" aria-label="Minimize">
          <Ic name="winMin" size={16} strokeWidth={1} />
        </button>
        <button className="caption" onClick={onMaximize} title={maximized ? "Restore Down" : "Maximize"} aria-label="Maximize">
          {maximized ? (
            <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
              <path d="M6.2 6.2h5.6v5.6H6.2z" />
              <path d="M4.4 10.2V4.4h5.8" />
            </svg>
          ) : (
            <Ic name="winMax" size={16} strokeWidth={1} />
          )}
        </button>
        <button className="caption close" onClick={onCloseWindow} title="Close" aria-label="Close">
          <Ic name="close" size={16} strokeWidth={1} />
        </button>
      </div>
    </div>
  );
}

/* ========================= ADDRESS ROW ========================= */

export function AddressRow({
  nodes,
  location,
  canBack,
  canFwd,
  canUp,
  query,
  focusAddr,
  onBack,
  onFwd,
  onUp,
  onRefresh,
  onNav,
  onQuery,
  onSearchSubmit,
  onAddrSubmit,
}: {
  nodes: Record<string, Node>;
  location: string;
  canBack: boolean;
  canFwd: boolean;
  canUp: boolean;
  query: string;
  focusAddr: number;
  onBack: () => void;
  onFwd: () => void;
  onUp: () => void;
  onRefresh: () => void;
  onNav: (id: string) => void;
  onQuery: (q: string) => void;
  onSearchSubmit: () => void;
  onAddrSubmit: (value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const node = nodes[location];

  useEffect(() => {
    if (focusAddr === 0) return;
    setDraft(displayPath(location, nodes));
    setEditing(true);
    const t = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusAddr]);

  const commit = () => {
    const value = draft;
    setEditing(false);
    if (!value.trim()) return;
    onAddrSubmit(value);
  };

  const crumbs = (() => {
    const out: { id: string; name: string }[] = [];
    let cur: Node | undefined = node;
    let guard = 0;
    while (cur && guard++ < 24) {
      out.unshift({ id: cur.id, name: cur.name });
      cur = cur.parent ? nodes[cur.parent] : undefined;
    }
    return out;
  })();

  return (
    <div className="h-[38px] flex items-center gap-1 px-1.5 chrome border-b hair shrink-0">
      <button className="ico-btn" disabled={!canBack} onClick={onBack} title="Back (Alt+Left)">
        <Ic name="back" size={16} />
      </button>
      <button className="ico-btn" disabled={!canFwd} onClick={onFwd} title="Forward (Alt+Right)">
        <Ic name="forward" size={16} />
      </button>
      <button className="ico-btn" disabled={!canUp} onClick={onUp} title="Up one level (Alt+Up)">
        <Ic name="up" size={16} />
      </button>

      <div
        className="flex-1 min-w-0 h-[26px] flex items-center gap-0.5 px-1.5 bg-[var(--surface)] border border-[var(--line-strong)] overflow-hidden"
        onClick={() => {
          setDraft(displayPath(location, nodes));
          setEditing(true);
          setTimeout(() => {
            inputRef.current?.focus();
            inputRef.current?.select();
          }, 0);
        }}
        title="Click to edit the path (Ctrl+L)"
      >
        {editing ? (
          <input
            ref={inputRef}
            className="w-full bg-transparent outline-none mono text-[12px] text-[var(--text)]"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setEditing(false);
            }}
          />
        ) : (
          <>
            <EntryIcon node={node} size={15} />
            <div className="flex items-center overflow-hidden">
              {crumbs.map((c, i) => (
                <span key={c.id} className="flex items-center min-w-0">
                  {i > 0 ? <Ic name="chevR" size={9} strokeWidth={2} className="text-[var(--text-3)] mx-0.5" /> : null}
                  <span
                    className="crumb max-w-[160px] truncate"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNav(c.id);
                    }}
                  >
                    {c.name}
                  </span>
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      <button className="ico-btn" onClick={onRefresh} title="Refresh (F5)">
        <Ic name="refresh" size={15} />
      </button>

      <div className="w-[170px] sm:w-[210px] h-[26px] flex items-center gap-1.5 px-2 bg-[var(--surface)] border border-[var(--line-strong)] focus-within:border-[var(--accent)]">
        <Ic name="search" size={13} className="text-[var(--text-2)]" />
        <input
          data-search
          className="w-full bg-transparent outline-none text-[12px] text-[var(--text)] placeholder:text-[var(--text-3)]"
          placeholder={`Search ${node?.name ?? ""}`}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") onSearchSubmit();
            if (e.key === "Escape") onQuery("");
          }}
        />
        {query ? (
          <button className="hover:text-[var(--text)] text-[var(--text-2)]" onClick={() => onQuery("")} title="Clear search">
            <Ic name="close" size={10} strokeWidth={1.8} />
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ========================= ACTIONS ROW ========================= */

export function ActionsRow({
  view,
  sort,
  preview,
  hidden,
  dual,
  sidebar,
  theme,
  canUndo,
  undoLabel,
  onCmd,
}: {
  view: ViewMode;
  sort: Sort;
  preview: boolean;
  hidden: boolean;
  dual: boolean;
  sidebar: boolean;
  theme: "light" | "dark";
  canUndo: boolean;
  undoLabel: string;
  onCmd: (cmd: string) => void;
}) {
  const viewBtn = (v: ViewMode, icon: string, title: string) => (
    <button
      className={`ico-btn ${view === v ? "on" : ""}`}
      title={title}
      onClick={() => onCmd(`view:${v}`)}
      style={view === v ? { color: "var(--accent)" } : undefined}
    >
      <Ic name={icon} size={15} />
    </button>
  );

  return (
    <div className="min-h-[34px] flex flex-wrap items-center gap-y-0.5 gap-x-0.5 px-1.5 py-0.5 chrome border-b hair shrink-0">
      <Dropdown
        icon="folderPlus"
        label="New"
        title="New folder, new file (Ctrl+Shift+N)"
        items={[
          { label: "Folder", icon: "folderPlus", onClick: () => onCmd("new:folder") },
          { label: "Text document", icon: "filePlus", onClick: () => onCmd("new:txt") },
          { label: "Bitmap image", icon: "filePlus", onClick: () => onCmd("new:png") },
          { label: "Shortcut", icon: "filePlus", disabled: true },
        ]}
      />
      <span className="w-px h-[18px] bg-[var(--line)] mx-1" />
      <button className="cmd" onClick={() => onCmd("cut")} title="Cut (Ctrl+X)">
        <Ic name="cut" size={15} /> Cut
      </button>
      <button className="cmd" onClick={() => onCmd("copy")} title="Copy (Ctrl+C)">
        <Ic name="copy" size={15} /> Copy
      </button>
      <button className="cmd" onClick={() => onCmd("paste")} title="Paste (Ctrl+V)">
        <Ic name="paste" size={15} /> Paste
      </button>
      <button className="cmd drop-1" onClick={() => onCmd("rename")} title="Rename (F2)">
        <Ic name="pencil" size={15} /> Rename
      </button>
      <button className="cmd drop-1" onClick={() => onCmd("delete")} title="Delete (Del)">
        <Ic name="bin" size={15} /> Delete
      </button>
      <button className="cmd drop-1" onClick={() => onCmd("props")} title="Properties (Alt+Enter)">
        <Ic name="info" size={15} /> Properties
      </button>

      <span className="w-px h-[18px] bg-[var(--line)] mx-1" />
      <span className="flex items-center gap-0.5">
        {viewBtn("details", "details", "Details view (Ctrl+Shift+1)")}
        {viewBtn("grid", "grid", "Grid view (Ctrl+Shift+2)")}
        {viewBtn("list", "list", "List view (Ctrl+Shift+3)")}
        {viewBtn("cards", "cards", "Cards view (Ctrl+Shift+4)")}
      </span>

      <Dropdown
        icon={sort.dir === "asc" ? "sortA" : "sortD"}
        title="Sort by"
        align="right"
        items={(["name", "modified", "type", "size"] as const).map((k) => ({
          label: k === "modified" ? "Date modified" : k.charAt(0).toUpperCase() + k.slice(1),
          checked: sort.key === k,
          onClick: () => onCmd(`sort:${k}`),
        }))}
      />

      <span className="w-px h-[18px] bg-[var(--line)] mx-1" />
      <button className={`cmd drop-2 ${preview ? "bg-[var(--sel)]" : ""}`} onClick={() => onCmd("toggle:preview")} title="Preview pane (Alt+P)">
        <Ic name="eye" size={15} /> Preview
      </button>
      <button className={`cmd drop-2 ${hidden ? "bg-[var(--sel)]" : ""}`} onClick={() => onCmd("toggle:hidden")} title="Show hidden items (Ctrl+H)">
        <Ic name="eyeOff" size={15} /> Hidden
      </button>
      <button className={`cmd drop-2 ${dual ? "bg-[var(--sel)]" : ""}`} onClick={() => onCmd("toggle:dual")} title="Dual pane (Ctrl+Shift+D)">
        <Ic name="pane" size={15} /> Dual
      </button>
      <button className={`cmd ${sidebar ? "" : "opacity-60"}`} onClick={() => onCmd("toggle:sidebar")} title="Navigation pane">
        <Ic name="list" size={15} /> Nav
      </button>

      <span className="w-px h-[18px] bg-[var(--line)] mx-1" />
      <button className="cmd drop-3" onClick={() => onCmd("undo")} disabled={!canUndo} title={`${undoLabel} (Ctrl+Z)`} style={!canUndo ? { opacity: 0.45 } : undefined}>
        <Ic name="restore" size={15} /> Undo
      </button>
      <button className="cmd" onClick={() => onCmd("palette")} title="Command palette (F1)">
        <Ic name="spark" size={15} /> Commands
      </button>

      <div className="ml-auto flex items-center gap-0.5 pl-2">
        <Dropdown
          icon="info"
          title="Help"
          align="right"
          items={[
            { label: "About rustyfiles-lite", icon: "info", onClick: () => onCmd("about") },
            { label: "Keyboard shortcuts", icon: "keyboard", onClick: () => onCmd("about:keys") },
            { label: "Source on GitHub", icon: "newwin", onClick: () => onCmd("github") },
            { sep: true },
            { label: "Settings", icon: "spark", disabled: true },
          ]}
        />
        <button className="ico-btn" onClick={() => onCmd("toggle:theme")} title="Switch to the other theme">
          <Ic name={theme === "light" ? "moon" : "sun"} size={15} />
        </button>
      </div>
    </div>
  );
}

/* ========================= STATUS BAR ========================= */

export function StatusBar({
  total,
  selCount,
  selSize,
  ram,
  cpu,
  ms,
  location,
  nodes,
}: {
  total: number;
  selCount: number;
  selSize: string;
  ram: number;
  cpu: number;
  ms: number;
  location: string;
  nodes: Record<string, Node>;
}) {
  const pct = Math.min(100, (ram / 2048) * 100);
  const node = nodes[location];
  return (
    <div className="h-[24px] flex items-center gap-3 px-2.5 chrome border-t hair text-[11.5px] shrink-0 overflow-hidden">
      <span className="truncate">
        {selCount > 0 ? (
          <>
            <strong className="font-semibold">{selCount}</strong> item{selCount > 1 ? "s" : ""} selected
            <span className="text-[var(--text-2)] mono ml-2">{selSize}</span>
          </>
        ) : (
          <>
            <strong className="font-semibold">{total}</strong> item{total === 1 ? "" : "s"}
          </>
        )}
      </span>
      <span className="text-[var(--text-3)] hidden sm:inline truncate">{node?.name}</span>
      <span className="mono text-[11px] text-[var(--text-2)] hidden md:inline" title="Time from navigation to a settled list">
        opened in {ms} ms
      </span>

      <div className="ml-auto flex items-center gap-2.5 shrink-0">
        <span className="mono text-[11px] text-[var(--text-2)] hidden lg:inline">CPU {cpu}%</span>
        <div className="flex items-center gap-1.5" title="Working set against the 2 GB ceiling">
          <span className="text-[10.5px] uppercase tracking-[0.08em] text-[var(--text-2)]">RAM</span>
          <div className="w-[84px] h-[6px] bg-[var(--press)] overflow-hidden">
            <div className="h-full meter-fill" style={{ width: `${Math.max(pct, 0.8)}%`, background: "var(--accent)" }} />
          </div>
          <span className="mono text-[11px]">{ram.toFixed(1)} MB</span>
          <span className="mono text-[11px] text-[var(--text-2)]">/ 2048</span>
        </div>
        <span className="mono text-[11px] text-[var(--text-2)] hidden md:inline">{typeLabel(node)}</span>
      </div>
    </div>
  );
}

/* ========================= TASKBAR ========================= */

export function Taskbar({
  running,
  focused,
  onToggle,
}: {
  running: boolean;
  focused: boolean;
  onToggle: () => void;
}) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const time = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const date = now.toLocaleDateString([], { month: "numeric", day: "numeric", year: "numeric" });

  return (
    <div className="h-10 shrink-0 flex items-center gap-1 px-1 bg-[#1b1b1b] border-t border-black/60 relative z-30">
      <button className="h-9 w-10 flex items-center justify-center hover:bg-white/10" title="Start">
        <WinLogo size={17} />
      </button>
      <div className="hidden sm:flex h-8 w-[210px] items-center gap-2 px-2.5 bg-white/10 hover:bg-white/[0.14] text-white/70 text-[12.5px]">
        <Ic name="search" size={14} />
        <span>Type here to search</span>
      </div>
      <div className="w-px h-6 bg-white/10 mx-1" />
      <button
        className={`h-9 px-3 flex items-center gap-2 text-white text-[12.5px] relative hover:bg-white/10 ${
          focused ? "bg-white/[0.08]" : ""
        }`}
        onClick={onToggle}
        title={focused ? "Minimize rustyfiles-lite" : "Restore rustyfiles-lite"}
      >
        <Brand size={17} />
        <span className="hidden md:inline">rustyfiles-lite</span>
        {running ? (
          <span
            className="absolute bottom-0 left-2 right-2 h-[2.5px]"
            style={{ background: focused ? "#4cc2ff" : "#4cc2ff88" }}
          />
        ) : null}
      </button>

      <div className="ml-auto flex items-center gap-1 pr-1">
        <button className="h-9 w-9 flex items-center justify-center text-white/80 hover:bg-white/10" title="Show hidden icons">
          <Ic name="chevU" size={13} />
        </button>
        <button className="h-9 w-9 flex items-center justify-center text-white/80 hover:bg-white/10" title="Network access">
          <Ic name="wifi" size={15} />
        </button>
        <button className="h-9 w-9 flex items-center justify-center text-white/80 hover:bg-white/10" title="Volume">
          <Ic name="vol" size={15} />
        </button>
        <div className="h-9 px-2 flex flex-col items-end justify-center text-white/90 text-[11.5px] leading-[1.15] hover:bg-white/10">
          <span className="mono">{time}</span>
          <span className="mono">{date}</span>
        </div>
        <button className="h-9 w-8 flex items-center justify-center text-white/80 hover:bg-white/10" title="Notification center">
          <Ic name="square" size={12} strokeWidth={1} />
        </button>
      </div>
    </div>
  );
}

/* ========================= DESKTOP ========================= */

export function Desktop({
  visible,
  closed,
  onOpen,
  onRecycle,
  onAbout,
}: {
  visible: boolean;
  closed: boolean;
  onOpen: () => void;
  onRecycle: () => void;
  onAbout: () => void;
}) {
  const [sel, setSel] = useState<string | null>(null);
  if (!visible) return null;

  const Icon = ({ id, label, glyph, onActivate }: { id: string; label: string; glyph: ReactNode; onActivate: () => void }) => (
    <button
      className={`w-[84px] py-1.5 px-1 flex flex-col items-center gap-1 border ${
        sel === id ? "bg-white/25 border-white/50" : "border-transparent"
      }`}
      onClick={() => setSel(id)}
      onDoubleClick={onActivate}
      style={{ color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,.85)" }}
    >
      <span className="drop-shadow-[0_2px_4px_rgba(0,0,0,.6)]">{glyph}</span>
      <span className="text-[11.5px] leading-tight text-center break-words">{label}</span>
    </button>
  );

  return (
    <div className="absolute inset-0" onPointerDown={() => setSel(null)} style={{ backgroundImage: "url(images/wallpaper.jpg)", backgroundSize: "cover", backgroundPosition: "center" }}>
      <div className="absolute inset-0 bg-black/10" />
      <div className="absolute top-2 left-2 flex flex-col gap-0.5">
        <Icon id="bin" label="Recycle Bin" glyph={<span style={{ color: "#eaf4fd" }}><Ic name="bin" size={30} strokeWidth={1.1} /></span>} onActivate={onRecycle} />
        <Icon id="app" label="rustyfiles-lite" glyph={<Brand size={32} />} onActivate={onOpen} />
        <Icon id="readme" label="README.md" glyph={<span style={{ color: "#fff" }}><Ic name="filePlus" size={30} strokeWidth={1.1} /></span>} onActivate={onAbout} />
      </div>
      {closed ? (
        <div className="absolute inset-x-0 bottom-16 flex justify-center pointer-events-none">
          <div className="px-4 py-2 bg-black/55 border border-white/20 text-white text-[12.5px] pop">
            Double-click <strong>rustyfiles-lite</strong> on the desktop to start it — cold start 180 ms.
          </div>
        </div>
      ) : null}
    </div>
  );
}
