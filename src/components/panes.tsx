import { useEffect, useRef } from "react";
import type { MouseEvent as RMouseEvent, ReactNode } from "react";
import {
  countDescendants,
  displayPath,
  formatDate,
  formatSize,
  folderSize,
  navChildren,
  typeLabel,
  type Node,
} from "../data/fs";
import type { Clip, ViewMode } from "../data/model";
import { EntryIcon, Ic } from "./icons";

/* ============================ SIDEBAR ============================ */

export function Sidebar({
  nodes,
  active,
  expanded,
  onToggleExpand,
  onNav,
  onContext,
  show,
}: {
  nodes: Record<string, Node>;
  active: string;
  expanded: Set<string>;
  onToggleExpand: (id: string) => void;
  onNav: (id: string) => void;
  onContext: (e: RMouseEvent, id: string) => void;
  show: boolean;
}) {
  const renderRow = (id: string, depth: number): ReactNode => {
    const node = nodes[id];
    if (!node) return null;
    const kids = navChildren(id, nodes);
    const isOpen = expanded.has(id);
    const isActive = active === id;
    const pad = 4 + depth * 13;
    return (
      <div key={id}>
        <div
          className={`nav-item ${isActive ? "active" : ""}`}
          style={{ paddingLeft: pad }}
          onClick={() => onNav(id)}
          onContextMenu={(e) => onContext(e, id)}
          onDoubleClick={() => onNav(id)}
          title={displayPath(id, nodes)}
        >
          <span
            className="w-[14px] h-[14px] inline-flex items-center justify-center text-[var(--text-2)] hover:text-[var(--text)]"
            onClick={(e) => {
              if (!kids.length) return;
              e.stopPropagation();
              onToggleExpand(id);
            }}
          >
            {kids.length ? <Ic name={isOpen ? "chevD" : "chevR"} size={10} strokeWidth={1.6} /> : null}
          </span>
          <EntryIcon node={node} size={16} />
          <span className="truncate">{node.name}</span>
        </div>
        {isOpen && kids.length ? <div>{kids.map((k) => renderRow(k, depth + 1))}</div> : null}
      </div>
    );
  };

  const Section = ({ id, label, icon }: { id: string; label: string; icon: ReactNode }) => {
    const isOpen = expanded.has(id);
    const kids = navChildren(id, nodes);
    return (
      <div className="mb-1">
        <div
          className="nav-item font-semibold text-[12px] text-[var(--text-2)]"
          style={{ paddingLeft: 4 }}
          onClick={() => onToggleExpand(id)}
        >
          <span className="w-[14px] h-[14px] inline-flex items-center justify-center">
            <Ic name={isOpen ? "chevD" : "chevR"} size={10} strokeWidth={1.6} />
          </span>
          <span className="text-[var(--accent)]">{icon}</span>
          <span className="truncate">{label}</span>
        </div>
        {isOpen ? <div>{kids.map((k) => renderRow(k, 1))}</div> : null}
      </div>
    );
  };

  const used = 168.4;
  const total = 237;
  const pct = Math.round((used / total) * 100);

  return (
    <aside
      className={`${show ? "show" : ""} sidebar w-[224px] min-w-[224px] flex-col border-r hair bg-[var(--surface-2)] overflow-y-auto`}
      style={{ display: "flex" }}
    >
      <div className="pt-1.5 pb-1">
        <Section
          id="quick"
          label="Quick access"
          icon={
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
              <path d="m8 2.3 1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6z" />
            </svg>
          }
        />
        <Section id="thispc" label="This PC" icon={<Ic name="pc" size={15} />} />
        <div className="mx-2 my-1.5 h-px bg-[var(--line)]" />
        {renderRow("recycle", 0)}
      </div>

      <div className="mt-auto sticky bottom-0 z-10 border-t hair p-2.5 bg-[var(--surface)]">
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-[11px] text-[var(--text-2)]">Local Disk (C:)</span>
          <span className="mono text-[11px]">{used} GB free</span>
        </div>
        <div className="h-[7px] w-full bg-[var(--press)] overflow-hidden">
          <div className="h-full meter-fill" style={{ width: `${pct}%`, background: "var(--accent)" }} />
        </div>
        <div className="flex justify-between mt-1 text-[10.5px] text-[var(--text-3)]">
          <span>{total} GB total</span>
          <span className="mono">{pct}% used</span>
        </div>
        <div className="mt-2 pt-2 border-t hair flex items-center justify-between text-[10.5px] text-[var(--text-3)]">
          <span>rustyfiles-lite 0.3.0</span>
          <span className="mono">win10-x64</span>
        </div>
      </div>
    </aside>
  );
}

/* ============================ EMPTY STATES ============================ */

function EmptyState({
  location,
  query,
  onAction,
}: {
  location: string;
  query: string;
  onAction: (kind: "net" | "refresh") => void;
}) {
  if (query) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-1.5 text-center px-6">
        <span className="text-[var(--text-3)]">
          <Ic name="search" size={30} strokeWidth={1.1} />
        </span>
        <div className="text-[13px]">No items match “{query}”</div>
        <div className="text-[12px] text-[var(--text-2)]">
          Press Enter to search every subfolder of this folder, or check the spelling.
        </div>
      </div>
    );
  }
  if (location === "network") {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 text-center px-6">
        <span className="text-[var(--text-3)]">
          <Ic name="net" size={30} strokeWidth={1.1} />
        </span>
        <div className="text-[13px]">Network discovery is off</div>
        <div className="text-[12px] text-[var(--text-2)] max-w-[360px]">
          Turn on network discovery to see computers and devices on this network. rustyfiles-lite sends nothing
          over the network while it is off.
        </div>
        <button className="cmd mt-1" style={{ border: "1px solid var(--line-strong)" }} onClick={() => onAction("net")}>
          Turn on network discovery
        </button>
      </div>
    );
  }
  if (location === "d") {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 text-center px-6">
        <span className="text-[var(--text-3)]">
          <Ic name="disc" size={30} strokeWidth={1.1} />
        </span>
        <div className="text-[13px]">Insert a disc</div>
        <div className="text-[12px] text-[var(--text-2)]">Insert a disc into DVD RW Drive (D:).</div>
        <button className="cmd mt-1" style={{ border: "1px solid var(--line-strong)" }} onClick={() => onAction("refresh")}>
          Refresh
        </button>
      </div>
    );
  }
  if (location === "recycle") {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-1.5 text-center px-6">
        <span className="text-[var(--text-3)]">
          <Ic name="bin" size={30} strokeWidth={1.1} />
        </span>
        <div className="text-[13px]">Recycle Bin is empty</div>
        <div className="text-[12px] text-[var(--text-2)]">Items you delete will be kept here until you empty it.</div>
      </div>
    );
  }
  return (
    <div className="h-full flex flex-col items-center justify-center gap-1.5 text-center px-6">
      <span className="text-[var(--text-3)]">
        <Ic name="folderPlus" size={30} strokeWidth={1.1} />
      </span>
      <div className="text-[13px]">This folder is empty.</div>
      <div className="text-[12px] text-[var(--text-2)]">Press Ctrl+Shift+N to create a new folder here.</div>
    </div>
  );
}

/* ============================ FILE LIST ============================ */

const GD = "minmax(150px,1fr) 146px 166px 96px";

export function FileList({
  entries,
  nodes,
  view,
  sort,
  sel,
  clip,
  location,
  query,
  renaming,
  onSort,
  onSelect,
  onOpen,
  onContext,
  onRenameCommit,
  onRenameCancel,
  onEmptyAction,
  listRef,
}: {
  entries: Node[];
  nodes: Record<string, Node>;
  view: ViewMode;
  sort: { key: string; dir: string };
  sel: string[];
  clip: Clip | null;
  location: string;
  query: string;
  renaming: string | null;
  onSort: (key: string) => void;
  onSelect: (id: string, e: RMouseEvent) => void;
  onOpen: (id: string) => void;
  onContext: (e: RMouseEvent, id: string | null) => void;
  onRenameCommit: (id: string, name: string) => void;
  onRenameCancel: () => void;
  onEmptyAction: (kind: "net" | "refresh") => void;
  listRef: React.RefObject<HTMLDivElement | null>;
}) {
  const renamingRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (renaming && renamingRef.current) {
      const el = renamingRef.current;
      el.focus();
      const dot = el.value.lastIndexOf(".");
      el.setSelectionRange(0, dot > 0 ? dot : el.value.length);
    }
  }, [renaming]);

  useEffect(() => {
    if (!sel.length || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-id="${sel[0]}"]`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [sel, listRef]);

  const isCut = (id: string) => clip?.mode === "cut" && clip.ids.includes(id);
  const renderName = (node: Node) =>
    renaming === node.id ? (
      <input
        ref={renamingRef}
        className="w-full bg-[var(--surface)] border border-[var(--accent)] px-1 text-[12.5px] outline-none text-[var(--text)]"
        defaultValue={node.name}
        onClick={(e) => e.stopPropagation()}
        onBlur={(e) => onRenameCommit(node.id, e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") onRenameCommit(node.id, (e.target as HTMLInputElement).value);
          if (e.key === "Escape") onRenameCancel();
        }}
      />
    ) : (
      <span className="truncate">{node.name}</span>
    );

  const cell = (node: Node) => (
    <div className="flex items-center gap-2 px-2 min-w-0">
      {node.img ? (
        <img src={node.img} alt="" className="w-4 h-4 object-cover border hair" />
      ) : (
        <EntryIcon node={node} size={16} />
      )}
      {renderName(node)}
    </div>
  );

  if (!entries.length) return <EmptyState location={location} query={query} onAction={onEmptyAction} />;

  const colHead = (label: string, key: string, extra = "") => (
    <button
      className={`flex items-center gap-1 px-2 h-full truncate text-left font-normal text-[var(--text-2)] hover:bg-[var(--hover)] ${extra}`}
      onClick={() => onSort(key)}
    >
      <span className="truncate">{label}</span>
      {sort.key === key ? (
        <Ic name={sort.dir === "asc" ? "chevU" : "chevD"} size={9} strokeWidth={2} className="text-[var(--accent)]" />
      ) : null}
    </button>
  );

  if (view === "details") {
    return (
      <div ref={listRef} className="h-full overflow-auto">
        <div
          className="gd sticky top-0 z-10 grid h-[26px] items-center bg-[var(--surface-2)] border-b hair text-[12px] position-sticky"
          style={{ gridTemplateColumns: GD }}
        >
          <div className="h-full flex items-stretch">{colHead("Name", "name")}</div>
          <div className="h-full flex items-stretch col-date">{colHead("Date modified", "modified")}</div>
          <div className="h-full flex items-stretch col-type">{colHead("Type", "type")}</div>
          <div className="h-full flex items-stretch justify-end">{colHead("Size", "size", "ml-auto")}</div>
        </div>
        <div className="pb-6">
          {entries.map((node) => (
            <div
              key={node.id}
              data-id={node.id}
              className={`row gd ${sel.includes(node.id) ? "sel" : ""} ${isCut(node.id) ? "cut" : ""}`}
              style={{ gridTemplateColumns: GD }}
              onClick={(e) => onSelect(node.id, e)}
              onDoubleClick={() => onOpen(node.id)}
              onContextMenu={(e) => onContext(e, node.id)}
            >
              {cell(node)}
              <div className="col-date px-2 truncate text-[var(--text-2)]">{formatDate(node.modified)}</div>
              <div className="col-type px-2 truncate text-[var(--text-2)]">{typeLabel(node)}</div>
              <div className="px-2 text-right mono text-[11.5px] text-[var(--text-2)]">
                {node.kind === "dir"
                  ? folderSize(node.id, nodes)
                    ? formatSize(folderSize(node.id, nodes))
                    : ""
                  : formatSize(node.size)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === "grid" || view === "cards") {
    const cellW = view === "grid" ? "w-[106px]" : "w-[236px]";
    const cellH = view === "grid" ? "h-[104px]" : "h-[62px]";
    return (
      <div ref={listRef} className="h-full overflow-auto p-2">
        <div className={`flex ${view === "grid" ? "flex-wrap" : "flex-col flex-wrap"} gap-1`} style={{ alignContent: "flex-start" }}>
          {entries.map((node) => (
            <div
              key={node.id}
              data-id={node.id}
              className={`${cellW} ${cellH} ${sel.includes(node.id) ? "sel" : ""} ${
                isCut(node.id) ? "cut" : ""
              } flex border border-transparent hover:bg-[var(--hover)] ${view === "grid" ? "flex-col items-center justify-center gap-1 px-1" : "flex-row items-center gap-2 px-2"}`}
              onClick={(e) => onSelect(node.id, e)}
              onDoubleClick={() => onOpen(node.id)}
              onContextMenu={(e) => onContext(e, node.id)}
              title={node.name}
            >
              {view === "grid" ? (
                <>
                  {node.img ? (
                    <img src={node.img} alt="" className="w-[54px] h-[38px] object-cover border hair" />
                  ) : (
                    <EntryIcon node={node} size={38} />
                  )}
                  <div className="text-[11.5px] text-center leading-tight line-clamp-2 w-full overflow-hidden">
                    {renderName(node)}
                  </div>
                </>
              ) : (
                <>
                  {node.img ? (
                    <img src={node.img} alt="" className="w-[44px] h-[32px] object-cover border hair" />
                  ) : (
                    <EntryIcon node={node} size={32} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] truncate">{renderName(node)}</div>
                    <div className="text-[11px] text-[var(--text-2)] truncate">
                      {typeLabel(node)} · {node.kind === "dir" ? `${countDescendants(node.id, nodes)} items` : formatSize(node.size)}
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* list view */
  return (
    <div ref={listRef} className="h-full overflow-auto p-1.5">
      <div className="flex flex-col flex-wrap gap-0.5" style={{ maxHeight: "100%", alignContent: "flex-start" }}>
        {entries.map((node) => (
          <div
            key={node.id}
            data-id={node.id}
            className={`row ${sel.includes(node.id) ? "sel" : ""} ${isCut(node.id) ? "cut" : ""} w-[220px]`}
            style={{ gridTemplateColumns: "1fr", border: "1px solid transparent" }}
            onClick={(e) => onSelect(node.id, e)}
            onDoubleClick={() => onOpen(node.id)}
            onContextMenu={(e) => onContext(e, node.id)}
          >
            {cell(node)}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================ PREVIEW PANE ============================ */

export function PreviewPane({
  node,
  nodes,
  onClose,
  show,
  onLook,
}: {
  node: Node | null;
  nodes: Record<string, Node>;
  onClose: () => void;
  show: boolean;
  onLook: () => void;
}) {
  const path = node ? displayPath(node.id, nodes) : "";
  const isImage = !!node?.img;
  const isText = node?.content !== undefined;

  return (
    <aside
      className={`${show ? "show" : ""} preview w-[300px] min-w-[300px] border-l hair flex-col bg-[var(--surface)]`}
      style={{ display: "flex" }}
    >
      <div className="h-[30px] flex items-center justify-between px-2 border-b hair bg-[var(--surface-2)]">
        <span className="text-[12px] text-[var(--text-2)]">Preview</span>
        <button className="ico-btn" title="Close preview pane (Alt+P)" onClick={onClose}>
          <Ic name="close" size={12} />
        </button>
      </div>

      {!node ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center px-6 text-[var(--text-2)]">
          <Ic name="eye" size={28} strokeWidth={1.1} />
          <div className="text-[12.5px]">Select a file to preview it</div>
          <div className="text-[11.5px] text-[var(--text-3)]">Space opens DirectLook for the selected item.</div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="p-3 border-b hair">
            {isImage ? (
              <img src={node.img} alt={node.name} className="w-full object-cover border hair" />
            ) : node.kind === "dir" ? (
              <div className="h-[132px] flex flex-col items-center justify-center gap-2 bg-[var(--surface-2)] border hair">
                <EntryIcon node={node} size={44} />
                <span className="text-[11.5px] text-[var(--text-2)]">
                  {countDescendants(node.id, nodes)} items, {formatSize(folderSize(node.id, nodes))}
                </span>
              </div>
            ) : isText ? (
              <pre className="mono text-[11px] leading-[1.45] whitespace-pre-wrap break-words max-h-[220px] overflow-auto bg-[var(--surface-2)] border hair p-2 text-[var(--text-2)]">
                {node.content}
              </pre>
            ) : (
              <div className="h-[132px] flex flex-col items-center justify-center gap-2 bg-[var(--surface-2)] border hair">
                <EntryIcon node={node} size={44} />
                <span className="text-[11.5px] text-[var(--text-2)]">No preview available</span>
              </div>
            )}
            <div className="mt-2.5 text-[13px] font-semibold break-words">{node.name}</div>
            <div className="text-[11.5px] text-[var(--text-2)]">{typeLabel(node)}</div>
            {node.kind === "file" && !isText && !isImage ? (
              <button className="cmd mt-2" style={{ border: "1px solid var(--line-strong)" }} onClick={onLook}>
                <Ic name="eye" size={14} /> Open with DirectLook
              </button>
            ) : null}
          </div>

          <dl className="p-3 text-[12px] space-y-1.5">
            <div className="flex gap-2">
              <dt className="w-[74px] shrink-0 text-[var(--text-2)]">Type</dt>
              <dd className="min-w-0 break-words">{typeLabel(node)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-[74px] shrink-0 text-[var(--text-2)]">Size</dt>
              <dd className="mono text-[11.5px]">
                {node.kind === "dir" ? formatSize(folderSize(node.id, nodes)) : formatSize(node.size)}
                {node.kind === "file" ? ` (${(node.size ?? 0).toLocaleString()} bytes)` : ""}
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-[74px] shrink-0 text-[var(--text-2)]">Modified</dt>
              <dd className="mono text-[11.5px]">{formatDate(node.modified)}</dd>
            </div>
            {isImage ? (
              <div className="flex gap-2">
                <dt className="w-[74px] shrink-0 text-[var(--text-2)]">Dimensions</dt>
                <dd className="mono text-[11.5px]">{node.ext === "png" ? "1920 × 1080" : "4032 × 3024"}</dd>
              </div>
            ) : null}
            <div className="flex gap-2">
              <dt className="w-[74px] shrink-0 text-[var(--text-2)]">Location</dt>
              <dd className="min-w-0 break-all mono text-[11px] text-[var(--text-2)]">{path}</dd>
            </div>
          </dl>
        </div>
      )}
    </aside>
  );
}
