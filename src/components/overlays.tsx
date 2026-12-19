import { useEffect, useMemo, useRef, useState } from "react";
import {
  countDescendants,
  displayPath,
  formatDate,
  formatSize,
  folderSize,
  typeLabel,
  type Node,
} from "../data/fs";
import type { CtxMenu, Toast } from "../data/model";
import type { DropItem } from "./chrome";
import { Brand, EntryIcon, Ic } from "./icons";

/* ========================= CONTEXT MENU ========================= */

export function ContextMenu({
  menu,
  items,
  onClose,
}: {
  menu: CtxMenu;
  items: DropItem[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      // ignore presses inside the menu itself, otherwise the menu unmounts
      // before the click on the item lands
      if (ref.current && ref.current.contains(e.target as HTMLElement)) return;
      onClose();
    };
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", k);
    };
  }, [onClose]);

  const pos = () => {
    const w = 236;
    const h = Math.min(430, items.length * 29 + 12);
    const x = menu.x + w > window.innerWidth - 8 ? window.innerWidth - w - 8 : menu.x;
    const y = menu.y + h > window.innerHeight - 48 ? Math.max(8, menu.y - h) : menu.y;
    return { left: Math.max(4, x), top: Math.max(4, y) };
  };

  return (
    <div className="fixed inset-0 z-[60]" onContextMenu={(e) => e.preventDefault()}>
      <div
        ref={ref}
        className="absolute p-[3px] pop border border-[var(--line-strong)] shadow-[var(--shadow)]"
        style={{ ...pos(), background: "var(--menu)", minWidth: 236 }}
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
                onClose();
                it.onClick?.();
              }}
            >
              <span className="w-[16px] flex justify-center text-[var(--text-2)]">
                {it.icon ? <Ic name={it.icon} size={15} /> : null}
              </span>
              <span className="flex-1 truncate">{it.label}</span>
              {it.checked ? <Ic name="check" size={13} strokeWidth={1.8} className="text-[var(--accent)]" /> : null}
            </button>
          )
        )}
      </div>
    </div>
  );
}

/* ========================= COMMAND PALETTE ========================= */

export interface Command {
  label: string;
  icon: string;
  keys?: string;
  run: () => void;
}

export function CommandPalette({
  nodes,
  commands,
  onClose,
}: {
  nodes: Record<string, Node>;
  commands: Command[];
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => inputRef.current?.focus(), []);

  const folders = useMemo(() => {
    const ids = ["quick", "thispc", "desktop", "documents", "downloads", "pictures", "videos", "music", "c", "windows", "pf-rustyfiles", "recycle"];
    return ids.filter((id) => nodes[id]).map((id) => ({ id, name: nodes[id].name }));
  }, [nodes]);

  const query = q.trim().toLowerCase();
  const cmdHits = commands.filter((c) => !query || c.label.toLowerCase().includes(query));
  const dirHits = folders.filter((f) => !query || f.name.toLowerCase().includes(query));
  const rows: { kind: "cmd" | "dir"; label: string; icon: string; keys?: string; id?: string; run?: () => void }[] = [
    ...cmdHits.map((c) => ({ kind: "cmd" as const, label: c.label, icon: c.icon, keys: c.keys, run: c.run })),
    ...dirHits.map((f) => ({ kind: "dir" as const, label: f.name, icon: "folder", id: f.id })),
  ];

  const active = Math.min(idx, Math.max(0, rows.length - 1));

  const run = (i: number) => {
    const row = rows[i];
    if (!row) return;
    onClose();
    if (row.kind === "cmd") row.run?.();
    else if (row.id) window.dispatchEvent(new CustomEvent("rf:goto", { detail: row.id }));
  };

  return (
    <div className="absolute inset-0 z-[55] bg-black/25 flex justify-center pt-[12vh]" onPointerDown={onClose}>
      <div
        className="dialog w-[min(620px,92%)] h-fit max-h-[62vh] flex flex-col border border-[var(--line-strong)] shadow-[var(--shadow)]"
        style={{ background: "var(--menu)" }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3 h-[46px] border-b hair shrink-0">
          <Ic name="spark" size={16} className="text-[var(--accent)]" />
          <input
            ref={inputRef}
            className="flex-1 bg-transparent outline-none text-[14px] text-[var(--text)] placeholder:text-[var(--text-3)]"
            placeholder="Type a command or a folder name…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "ArrowDown") setIdx((i) => Math.min(i + 1, rows.length - 1));
              if (e.key === "ArrowUp") setIdx((i) => Math.max(i - 1, 0));
              if (e.key === "Enter") run(active);
              if (e.key === "Escape") onClose();
            }}
          />
          <span className="mono text-[10.5px] text-[var(--text-3)] border hair px-1.5 py-0.5">ESC</span>
        </div>
        <div className="overflow-y-auto py-1">
          {rows.length === 0 ? (
            <div className="px-4 py-6 text-center text-[12.5px] text-[var(--text-2)]">
              Nothing matches “{q}”. Try “preview”, “dual” or “hidden”.
            </div>
          ) : (
            rows.map((row, i) => (
              <div key={`${row.kind}-${row.label}`}>
                {i === 0 || rows[i - 1].kind !== row.kind ? (
                  <div className="px-4 pt-2 pb-1 text-[10.5px] uppercase tracking-[0.1em] text-[var(--text-3)]">
                    {row.kind === "cmd" ? "Commands" : "Folders"}
                  </div>
                ) : null}
                <button
                  className={`w-full flex items-center gap-3 px-4 h-[32px] text-left text-[13px] ${
                    i === active ? "" : ""
                  }`}
                  style={i === active ? { background: "var(--sel)" } : undefined}
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => run(i)}
                >
                  <span className="w-[16px] flex justify-center text-[var(--text-2)]">
                    {row.kind === "dir" ? <EntryIcon node={nodes[row.id!]} size={15} /> : <Ic name={row.icon} size={15} />}
                  </span>
                  <span className="flex-1 truncate">{row.label}</span>
                  {row.keys ? <span className="mono text-[11px] text-[var(--text-2)]">{row.keys}</span> : null}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* ========================= DIALOG CHROME ========================= */

function DialogFrame({
  title,
  icon,
  onClose,
  width = 520,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  onClose: () => void;
  width?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="absolute inset-0 z-[58] bg-black/30 flex items-center justify-center p-4" onPointerDown={onClose}>
      <div
        className="dialog flex flex-col max-h-full border border-[var(--line-strong)] shadow-[var(--shadow)]"
        style={{ background: "var(--menu)", width: `min(${width}px, 100%)` }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="h-[32px] flex items-center gap-2 px-2.5 chrome border-b hair shrink-0">
          <span className="text-[var(--text-2)]">{icon ?? <Brand size={14} />}</span>
          <span className="text-[12.5px] flex-1 truncate">{title}</span>
          <button className="caption close !w-[30px]" onClick={onClose} aria-label="Close">
            <Ic name="close" size={13} strokeWidth={1.2} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ========================= PROPERTIES ========================= */

export function PropertiesDialog({
  node,
  nodes,
  onClose,
}: {
  node: Node;
  nodes: Record<string, Node>;
  onClose: () => void;
}) {
  const isDir = node.kind !== "file";
  const size = isDir ? folderSize(node.id, nodes) : (node.size ?? 0);
  const files = isDir ? countDescendants(node.id, nodes) : 0;
  const Row = ({ k, v, mono = false }: { k: string; v: string; mono?: boolean }) => (
    <div className="flex gap-3 py-[3px] text-[12.5px]">
      <div className="w-[96px] shrink-0 text-[var(--text-2)]">{k}</div>
      <div className={`min-w-0 break-words ${mono ? "mono text-[11.5px]" : ""}`}>{v}</div>
    </div>
  );

  return (
    <DialogFrame title={`${node.name} Properties`} icon={<EntryIcon node={node} size={14} />} onClose={onClose} width={460}>
      <div className="p-4 overflow-y-auto">
        <div className="flex items-center gap-3 pb-3 border-b hair">
          <EntryIcon node={node} size={40} />
          <div className="min-w-0">
            <div className="text-[14px] font-semibold truncate">{node.name}</div>
            <div className="text-[12px] text-[var(--text-2)]">{typeLabel(node)}</div>
          </div>
        </div>
        <div className="pt-2">
          <Row k="Type of file" v={typeLabel(node)} />
          <Row k="Location" v={displayPath(node.parent ?? node.id, nodes)} mono />
          <Row k="Size" v={`${formatSize(size)} (${size.toLocaleString()} bytes)`} mono />
          {isDir ? <Row k="Contains" v={`${files} file${files === 1 ? "" : "s"} and folders`} /> : null}
          <Row k="Created" v={formatDate(node.modified)} mono />
          <Row k="Modified" v={formatDate(node.modified)} mono />
        </div>
        <div className="mt-3 pt-3 border-t hair space-y-1.5">
          <label className="flex items-center gap-2 text-[12.5px]">
            <input type="checkbox" defaultChecked={false} /> Read-only
          </label>
          <label className="flex items-center gap-2 text-[12.5px]">
            <input type="checkbox" defaultChecked={!!node.hidden} /> Hidden
          </label>
          {node.system ? (
            <label className="flex items-center gap-2 text-[12.5px] text-[var(--text-2)]">
              <input type="checkbox" defaultChecked disabled /> System file (managed by Windows)
            </label>
          ) : null}
        </div>
      </div>
      <div className="px-4 py-2.5 border-t hair flex justify-end gap-2 shrink-0 chrome">
        <button className="cmd min-w-[76px] justify-center" style={{ border: "1px solid var(--line-strong)" }} onClick={onClose}>
          OK
        </button>
        <button className="cmd min-w-[76px] justify-center" style={{ border: "1px solid var(--line-strong)" }} onClick={onClose}>
          Cancel
        </button>
        <button className="cmd min-w-[76px] justify-center" disabled style={{ border: "1px solid var(--line-strong)", opacity: 0.5 }}>
          Apply
        </button>
      </div>
    </DialogFrame>
  );
}

/* ========================= ABOUT / RELEASE ========================= */

const SHORTCUTS: [string, string][] = [
  ["Ctrl+T / Ctrl+W", "New tab / close tab"],
  ["Ctrl+L or Alt+D", "Address bar"],
  ["Ctrl+F", "Search this folder"],
  ["F1 or Ctrl+Shift+P", "Command palette"],
  ["Ctrl+Shift+1…4", "Details, grid, list, cards"],
  ["Ctrl+Shift+D", "Dual pane"],
  ["Alt+P", "Preview pane"],
  ["Space", "DirectLook preview"],
  ["F2", "Rename"],
  ["Delete", "Send to Recycle Bin"],
  ["Ctrl+Z", "Undo"],
  ["Ctrl+H", "Show hidden items"],
];

export function AboutDialog({
  onClose,
  onToast,
  initialTab = "about",
}: {
  onClose: () => void;
  onToast: (text: string) => void;
  initialTab?: "about" | "keys";
}) {
  const [tab, setTab] = useState<"about" | "keys">(initialTab);
  const copy = (text: string, label: string) => {
    try {
      navigator.clipboard?.writeText(text);
      onToast(label);
    } catch {
      onToast("Clipboard is not available in this browser");
    }
  };

  const Req = ({ k, v }: { k: string; v: string }) => (
    <div className="flex gap-3 py-[5px] text-[12.5px] border-b hair last:border-0">
      <div className="w-[92px] shrink-0 text-[var(--text-2)]">{k}</div>
      <div className="min-w-0">{v}</div>
    </div>
  );

  return (
    <DialogFrame title="About rustyfiles-lite" onClose={onClose} width={720}>
      <div className="flex border-b hair chrome shrink-0">
        {(["about", "keys"] as const).map((t) => (
          <button
            key={t}
            className="h-[30px] px-4 text-[12.5px] relative"
            style={tab === t ? { background: "var(--menu)", color: "var(--text)" } : { color: "var(--text-2)" }}
            onClick={() => setTab(t)}
          >
            {t === "about" ? "General" : "Keyboard"}
            {tab === t ? <span className="absolute left-0 right-0 bottom-0 h-[2px]" style={{ background: "var(--accent)" }} /> : null}
          </button>
        ))}
      </div>

      {tab === "about" ? (
        <div className="overflow-y-auto">
          <div
            className="relative h-[168px] bg-cover bg-center"
            style={{ backgroundImage: "url(images/about-hero.jpg)" }}
          >
            <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(4,10,18,.88) 0%, rgba(4,10,18,.55) 55%, rgba(4,10,18,.25) 100%)" }} />
            <div className="absolute inset-0 p-5 flex flex-col justify-center text-white">
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-white/70">
                <Brand size={14} /> rustyfiles-lite 0.3.0 · win10-x64
              </div>
              <div className="flex items-end gap-3 mt-1.5">
                <span className="mono font-bold leading-none" style={{ fontSize: 46 }}>
                  41 MB
                </span>
                <span className="text-[12.5px] leading-tight pb-1.5 text-white/85 max-w-[330px]">
                  private working set with a folder of 100,000 files listed — File Explorer 87 MB, Files 278 MB.
                </span>
              </div>
              <div className="mt-2.5 flex items-center gap-2 text-[12px] text-white/85">
                <Ic name="check" size={13} strokeWidth={2} className="text-[#4cc2ff]" />
                Hard ceiling 2048 MB · never exceeds it on a 2 GB machine
              </div>
            </div>
          </div>

          <div className="p-5 space-y-5">
            <section>
              <h3 className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-3)] mb-1.5">Requirements</h3>
              <Req k="Operating system" v="Windows 10, version 1809 or newer, x64 — and nothing else. No Windows 7/8, no Windows 11-only APIs." />
              <Req k="Memory" v="512 MB free to run; 2 GB ceiling enforced by the app (Settings › Advanced)." />
              <Req k="Disk" v="41 MB installed, single executable, no runtime to download." />
              <Req k="Runtime" v="None — no Electron, no WebView2, no .NET. GPUI draws every pixel on the GPU." />
              <Req k="Language" v="49 languages, English and العربية included." />
            </section>

            <section>
              <h3 className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-3)] mb-2">Source</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                <a
                  href="https://github.com/gelenmedya/rustyfiles"
                  target="_blank"
                  rel="noreferrer"
                  className="block p-3 border hair hover:border-[var(--accent)] transition-colors"
                >
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                    <Ic name="newwin" size={14} className="text-[var(--accent)]" /> gelenmedya/rustyfiles
                  </div>
                  <p className="text-[11.5px] text-[var(--text-2)] mt-1 leading-snug">
                    Upstream: tabs, dual panes, archives as folders, DirectLook. MIT. Windows 11 and macOS.
                  </p>
                </a>
                <div className="p-3 border hair" style={{ borderColor: "var(--accent)" }}>
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold">
                    <Brand size={14} /> rustyfiles-lite
                  </div>
                  <p className="text-[11.5px] text-[var(--text-2)] mt-1 leading-snug">
                    This build: the same core features, cut down to fit a 2 GB Windows 10 machine. Everything except
                    macOS, the Dock and the video decoder.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-3)] mb-1.5">Install</h3>
              <a
                href="rustyfiles-lite.hta"
                download="rustyfiles-lite.hta"
                className="flex items-center justify-center gap-2 w-full h-[42px] mb-2.5 text-[13.5px] font-semibold no-underline"
                style={{ background: "var(--accent)", color: "var(--accent-text)" }}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M2.5 13.5h11" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Download rustyfiles-lite.hta — runs on Windows 10, no install
              </a>
              <div className="border hair bg-[var(--surface-2)]">
                <div className="flex items-center justify-between px-3 h-[28px] border-b hair">
                  <span className="text-[11px] text-[var(--text-2)]">PowerShell</span>
                  <button className="cmd h-[22px]" onClick={() => copy("winget install gelenmedya.rustyfiles-lite", "Install command copied")}>
                    <Ic name="copy" size={13} /> Copy
                  </button>
                </div>
                <pre className="mono text-[11.5px] p-3 overflow-x-auto leading-relaxed">
{`winget install gelenmedya.rustyfiles-lite

# or build from source (Rust 1.95+)
git clone https://github.com/gelenmedya/rustyfiles-lite.git
cd rustyfiles-lite && .\\scripts\\install.ps1`}
                </pre>
              </div>
              <p dir="rtl" lang="ar" className="text-[12.5px] text-[var(--text-2)] mt-2.5 leading-relaxed">
                هذا البناء مخصص لأنظمة ويندوز 10 فقط، ويعمل بسلاسة على أقل من 2 جيجابايت من الرام دون أي مكتبات
                إضافية.
              </p>
            </section>
          </div>
        </div>
      ) : (
        <div className="p-5 overflow-y-auto">
          <p className="text-[12.5px] text-[var(--text-2)] mb-3">
            Every shortcut can be re-bound in Settings › Actions. These are the defaults.
          </p>
          <div className="grid sm:grid-cols-2 gap-x-6">
            {SHORTCUTS.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-3 py-[5px] border-b hair text-[12.5px]">
                <span className="mono text-[11.5px] text-[var(--accent-2)] whitespace-nowrap">{k}</span>
                <span className="text-right text-[var(--text-2)]">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="px-4 py-2.5 border-t hair flex justify-end gap-2 shrink-0 chrome">
        <a className="cmd" href="https://github.com/gelenmedya/rustyfiles" target="_blank" rel="noreferrer">
          <Ic name="newwin" size={14} /> View on GitHub
        </a>
        <button
          className="cmd min-w-[76px] justify-center"
          style={{ background: "var(--accent)", color: "var(--accent-text)" }}
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </DialogFrame>
  );
}

/* ========================= DIRECTLOOK ========================= */

export function DirectLook({
  node,
  nodes,
  onClose,
  onPrev,
  onNext,
}: {
  node: Node;
  nodes: Record<string, Node>;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose, onPrev, onNext]);

  const text = node.content;

  return (
    <div className="absolute inset-0 z-[57] flex flex-col" style={{ background: "rgba(6,10,16,.86)" }} onPointerDown={onClose}>
      <div
        className="h-[38px] shrink-0 flex items-center gap-3 px-3 border-b border-white/15 text-white/90"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <EntryIcon node={node} size={16} />
        <span className="text-[13px] font-semibold truncate">{node.name}</span>
        <span className="text-[11.5px] text-white/60 truncate hidden sm:inline">{typeLabel(node)}</span>
        <span className="mono text-[11.5px] text-white/60 ml-auto">{formatSize(node.size)}</span>
        <button className="w-7 h-7 flex items-center justify-center hover:bg-white/15" onClick={onClose} aria-label="Close preview">
          <Ic name="close" size={14} />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center p-6" onPointerDown={(e) => e.stopPropagation()}>
        {node.img ? (
          <img src={node.img} alt={node.name} className="max-h-full max-w-full object-contain border border-white/20" />
        ) : text !== undefined ? (
          <pre className="mono text-[12.5px] leading-[1.6] text-white/90 bg-black/35 border border-white/15 p-5 max-h-full max-w-full overflow-auto whitespace-pre-wrap">
            {text}
          </pre>
        ) : node.kind === "dir" ? (
          <div className="text-center text-white/85">
            <EntryIcon node={node} size={72} />
            <div className="mt-3 text-[14px]">{node.name}</div>
            <div className="text-[12.5px] text-white/60">
              {countDescendants(node.id, nodes)} items · {formatSize(folderSize(node.id, nodes))}
            </div>
          </div>
        ) : (
          <div className="text-center text-white/80">
            <EntryIcon node={node} size={76} />
            <div className="mt-3 text-[14px]">No preview available</div>
            <div className="text-[12.5px] text-white/55 max-w-[420px]">
              rustyfiles-lite has no decoder for “.{node.ext}” — the file would open in its registered Windows
              application.
            </div>
          </div>
        )}
      </div>

      <div
        className="h-[34px] shrink-0 flex items-center justify-center gap-4 border-t border-white/15 text-[11.5px] text-white/65"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button className="cmd !text-white/75 hover:bg-white/10" onClick={onPrev}>
          <Ic name="chevL" size={13} /> Previous
        </button>
        <span className="mono hidden sm:inline">Space or Esc to close · ← → to browse</span>
        <button className="cmd !text-white/75 hover:bg-white/10" onClick={onNext}>
          Next <Ic name="chevR" size={13} />
        </button>
      </div>
    </div>
  );
}

/* ========================= TOASTS ========================= */

export function Toasts({
  toasts,
  onAction,
  onDismiss,
}: {
  toasts: Toast[];
  onAction: (t: Toast) => void;
  onDismiss: (id: number) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div className="absolute right-3 bottom-8 z-[56] flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pop pointer-events-auto w-[320px] border border-[var(--line-strong)] shadow-[var(--shadow)] flex"
          style={{ background: "var(--menu)" }}
        >
          <div className="w-[3px] shrink-0" style={{ background: "var(--accent)" }} />
          <div className="flex-1 px-3 py-2.5">
            <div className="text-[12.5px] leading-snug">{t.text}</div>
            {t.action ? (
              <button
                className="mt-1.5 text-[12px] font-semibold underline underline-offset-2"
                style={{ color: "var(--accent-2)" }}
                onClick={() => onAction(t)}
              >
                {t.action}
              </button>
            ) : null}
          </div>
          <button className="w-7 flex items-center justify-center text-[var(--text-2)] hover:bg-[var(--hover)]" onClick={() => onDismiss(t.id)}>
            <Ic name="close" size={11} strokeWidth={1.6} />
          </button>
        </div>
      ))}
    </div>
  );
}
