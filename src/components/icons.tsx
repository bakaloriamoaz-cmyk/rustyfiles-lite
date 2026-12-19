import type { Node } from "../data/fs";

/* ------------------------------------------------------------------ *
 * UI glyphs — 16×16, stroked, drawn to sit next to Segoe MDL2 icons  *
 * ------------------------------------------------------------------ */

const P: Record<string, string[]> = {
  back: ["M14 8H5.6", "M9.2 4.4 5.6 8l3.6 3.6"],
  forward: ["M2 8h8.4", "M6.8 4.4 10.4 8l-3.6 3.6"],
  up: ["M8 13.4V3.2", "M4.4 6.8 8 3.2l3.6 3.6"],
  refresh: ["M13.2 8A5.2 5.2 0 1 1 11.6 4.4", "M13.4 2.4v3h-3"],
  search: ["M7 12.2A5.2 5.2 0 1 0 7 1.8a5.2 5.2 0 0 0 0 10.4z", "M10.8 10.8 14.2 14.2"],
  star: ["m8 2.3 1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6z"],
  starFill: [],
  pc: ["M1.6 3.2h12.8v7.6H1.6z", "M5.4 13.4h5.2", "M8 10.8v2.6"],
  drive: ["M2 6.2h12v5.6H2z", "M4.4 9h2.4", "M11.8 9h1.4"],
  disc: ["M8 13.4A5.4 5.4 0 1 0 8 2.6a5.4 5.4 0 0 0 0 10.8z", "M8 9.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2z"],
  net: [
    "M8 13.6A5.6 5.6 0 1 0 8 2.4a5.6 5.6 0 0 0 0 11.2z",
    "M2.4 8h11.2",
    "M8 2.4c1.6 1.7 2.4 3.5 2.4 5.6S9.6 12.5 8 13.6C6.4 12.5 5.6 10.7 5.6 8S6.4 4.1 8 2.4z",
  ],
  bin: [
    "M3.4 4.6h9.2l-.8 8a1 1 0 0 1-1 .9H5.2a1 1 0 0 1-1-.9z",
    "M2.4 4.6h11.2",
    "M6.2 4.6V3.1a.7.7 0 0 1 .7-.7h2.2a.7.7 0 0 1 .7.7v1.5",
    "M6.7 7.2v3.6M9.3 7.2v3.6",
  ],
  home: ["M2.4 7.4 8 2.4l5.6 5", "M3.9 6.7v6.4h8.2V6.7"],
  close: ["M4.2 4.2l7.6 7.6", "M11.8 4.2l-7.6 7.6"],
  plus: ["M8 3.4v9.2", "M3.4 8h9.2"],
  minus: ["M3.4 8h9.2"],
  square: ["M4.4 4.4h7.2v7.2H4.4z"],
  cut: [
    "M4.6 3.4 11 11.6",
    "M11.4 3.4 5 11.6",
    "M4.3 13.1a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5z",
    "M11.7 13.1a1.75 1.75 0 1 0 0-3.5 1.75 1.75 0 0 0 0 3.5z",
  ],
  copy: ["M6.2 5.6h6.3v8H6.2z", "M3.5 10.6V3.6h6.7"],
  paste: ["M6 2.9h4v2H6z", "M6.1 3.6H4.2v9.8h7.6V3.6h-1.9", "M6.4 7.6h3.2M6.4 9.8h3.2"],
  pencil: ["m10.6 3.2 2.2 2.2-6.9 6.9-2.9.7.7-2.9z"],
  info: ["M8 14.2A6.2 6.2 0 1 0 8 1.8a6.2 6.2 0 0 0 0 12.4z", "M8 7.3v4", "M8 4.7h.01"],
  details: ["M2.6 4.2h10.8", "M2.6 8h10.8", "M2.6 11.8h10.8"],
  grid: [
    "M2.6 2.6h4.4v4.4H2.6z",
    "M9 2.6h4.4v4.4H9z",
    "M2.6 9h4.4v4.4H2.6z",
    "M9 9h4.4v4.4H9z",
  ],
  list: ["M2.6 4.2h2v2h-2z", "M6.4 5.2h7", "M2.6 9.4h2v2h-2z", "M6.4 10.4h7"],
  cards: ["M2.6 3.4h4v9.2h-4z", "M7.8 3.4h5.6v4H7.8z", "M7.8 8.8h5.6v3.8H7.8z"],
  eye: ["M1.4 8s2.7-4.2 6.6-4.2S14.6 8 14.6 8s-2.7 4.2-6.6 4.2S1.4 8 1.4 8z", "M8 9.7a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z"],
  eyeOff: ["M1.4 8s2.7-4.2 6.6-4.2S14.6 8 14.6 8s-2.7 4.2-6.6 4.2S1.4 8 1.4 8z", "M3.2 12.8 12.8 3.2"],
  sun: [
    "M8 11.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z",
    "M8 1.4v1.5M8 13.1v1.5M1.4 8h1.5M13.1 8h1.5M3.3 3.3l1.1 1.1M11.6 11.6l1.1 1.1M12.7 3.3l-1.1 1.1M4.4 11.6l-1.1 1.1",
  ],
  moon: ["M12.9 9.9A5.4 5.4 0 0 1 6.1 3.1a5.7 5.7 0 1 0 6.8 6.8z"],
  chevR: ["m6.2 3.4 4.6 4.6-4.6 4.6"],
  chevL: ["M9.8 3.4 5.2 8l4.6 4.6"],
  chevD: ["M3.4 6.2 8 10.8l4.6-4.6"],
  chevU: ["M3.4 9.8 8 5.2l4.6 4.6"],
  check: ["m3.4 8.4 3.1 3.1 6.1-7"],
  folderPlus: ["M1.9 4.4A1.5 1.5 0 0 1 3.4 2.9H6l1.4 1.6h5.2a1.5 1.5 0 0 1 1.5 1.5v6.1a.9.9 0 0 1-.9.9H2.8a.9.9 0 0 1-.9-.9z", "M8 7.6v4", "M6 9.6h4"],
  filePlus: ["M9.2 1.7H4.6a1 1 0 0 0-1 1v10.6a1 1 0 0 0 1 1h6.8a1 1 0 0 0 1-1V5.2z", "M9.2 1.7v3.5h3.4", "M8 8.2v3.4M6.3 9.9h3.4"],
  pin: ["M9.6 1.6 14.4 6.4", "M10.9 2.9 8.6 5.2l-3.5.9 4.9 4.9.9-3.5 2.3-2.3", "M6.5 9.5 2.4 13.6"],
  restore: ["M2.6 6.6A5.6 5.6 0 1 1 4.2 12", "M2.4 3v3.6H6"],
  arrowR: ["M2.8 8h10.4", "M9.6 4.4 13.2 8l-3.6 3.6"],
  newwin: ["M8.6 2.4H2.6v11h8.4V8.4", "M9.8 2.4h3.8v3.8", "M13.6 2.4 7.6 8.4"],
  spark: ["M8 2.4 9.4 6.6 13.6 8 9.4 9.4 8 13.6 6.6 9.4 2.4 8 6.6 6.6z"],
  sortA: ["M4.6 12.6V3.6", "M2.2 6 4.6 3.6 7 6", "M9 4.4h4.8", "M9 8h4.8", "M9 11.6h4.8"],
  sortD: ["M4.6 3.4v9", "M2.2 10l2.4 2.4L7 10", "M9 4.4h4.8", "M9 8h4.8", "M9 11.6h4.8"],
  winMin: ["M3.8 11.4h8.4"],
  winMax: ["M4.4 4.4h7.2v7.2H4.4z"],
  wifi: ["M1.5 6.1a9.2 9.2 0 0 1 13 0", "M3.9 8.6a5.8 5.8 0 0 1 8.2 0", "M6.3 11a2.5 2.5 0 0 1 3.4 0", "M8 13.3h.01"],
  vol: ["M2.6 6.3h2.4L7.8 3.4v9.2L5 9.7H2.6z", "M10.2 6.1a2.9 2.9 0 0 1 0 3.8", "M11.9 4.3a5.5 5.5 0 0 1 0 7.4"],
  clock: ["M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12z", "M8 4.6V8l2.4 1.6"],
  pane: ["M2.4 3.4h11.2v9.2H2.4z", "M8 3.4v9.2"],
  keyboard: ["M1.8 4.4h12.4v7.2H1.8z", "M4.4 7h.01M6.8 7h.01M9.2 7h.01M11.6 7h.01", "M5 9.6h6"],
  hdd: ["M2 6.4h12v5.4H2z", "M4.6 9.1h2.2", "M11.4 9.1h1"],
};

export function Ic({
  name,
  size = 16,
  className = "",
  filled = false,
  strokeWidth = 1.3,
}: {
  name: keyof typeof P | string;
  size?: number;
  className?: string;
  filled?: boolean;
  strokeWidth?: number;
}) {
  const paths = P[name] ?? P.square;
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: "none" }}
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/* ---------------- brand mark ---------------- */

export function Brand({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" style={{ flex: "none" }}>
      <defs>
        <linearGradient id="rf-brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b9af0" />
          <stop offset="1" stopColor="#005fb8" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="1.5" width="15" height="13" rx="2" fill="url(#rf-brand)" />
      <path
        d="M2.6 5.2A1.2 1.2 0 0 1 3.8 4h2.1l1.1 1.3h4.6a1.2 1.2 0 0 1 1.2 1.2v5.3a1.2 1.2 0 0 1-1.2 1.2H3.8a1.2 1.2 0 0 1-1.2-1.2z"
        fill="#ffffff"
        opacity="0.94"
      />
      <path d="M9.7 6.4h1.6l-1.7 3.4h-1.6z" fill="#c46a2b" />
    </svg>
  );
}

export function WinLogo({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" style={{ flex: "none" }}>
      <path d="M1.2 3.4 7.1 2.5v5.2H1.2z" fill="#4cc2ff" />
      <path d="M8 2.4 14.8 1.4v6.3H8z" fill="#4cc2ff" />
      <path d="M1.2 8.6h5.9v5.1L1.2 12.8z" fill="#4cc2ff" />
      <path d="M8 8.6h6.8v6.2L8 13.8z" fill="#4cc2ff" />
    </svg>
  );
}

/* ---------------- entry icons ---------------- */

const FOLDER_BACK = "#f6c453";
const FOLDER_FRONT = "#ffd97a";

function FolderIcon({ size, muted = false }: { size: number; muted?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" style={{ flex: "none" }}>
      <path
        d="M1.4 3.6A1.6 1.6 0 0 1 3 2h3.1L7.5 3.6H13A1.6 1.6 0 0 1 14.6 5.2v6.9a1.4 1.4 0 0 1-1.4 1.4H2.8a1.4 1.4 0 0 1-1.4-1.4z"
        fill={muted ? "#c9c9c9" : FOLDER_BACK}
      />
      <path
        d="M1.4 5.6h13.2v6.5a1.4 1.4 0 0 1-1.4 1.4H2.8a1.4 1.4 0 0 1-1.4-1.4z"
        fill={muted ? "#dedede" : FOLDER_FRONT}
      />
      <path d="M1.4 5.6h13.2v1.1H1.4z" fill="#000000" opacity="0.07" />
    </svg>
  );
}

function Sheet({ size, badge, mark }: { size: number; badge: string; mark?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" style={{ flex: "none" }}>
      <path
        d="M3.6 1.7h5.9l3.1 3.1v9.1a.6.6 0 0 1-.6.6H4.2a.6.6 0 0 1-.6-.6z"
        fill="#ffffff"
        stroke="#9d9d9d"
        strokeWidth="0.9"
      />
      <path d="M9.5 1.7l3.1 3.1H10.2a.7.7 0 0 1-.7-.7z" fill="#dcdcdc" stroke="#9d9d9d" strokeWidth="0.9" />
      <g clipPath="url(#clip)" />
      {mark}
      <rect x="0" y="0" width="16" height="16" fill="none" />
      {badge ? <rect x="4.7" y="11.4" width="6.6" height="1.9" rx="0.4" fill={badge} /> : null}
    </svg>
  );
}

function marks(ext: string): React.ReactNode {
  const line = (y: number) => <path key={y} d={`M5.6 ${y}h5`} stroke="#7a7a7a" strokeWidth="0.9" strokeLinecap="round" />;
  switch (ext) {
    case "txt":
    case "md":
    case "toml":
    case "ini":
      return (
        <g>{[6.4, 8.2, 10].map((y) => line(y))}</g>
      );
    case "exe":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.6" fill="#2b7cd3" />
          <path d="M5.2 7.4h5.6" stroke="#ffffff" strokeWidth="0.8" />
        </g>
      );
    case "dll":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.6" fill="#5b6b8c" />
          <circle cx="8" cy="8.3" r="1.2" fill="none" stroke="#fff" strokeWidth="0.8" />
        </g>
      );
    case "jpg":
    case "jpeg":
    case "png":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#2f9e6e" />
          <path d="M5.4 10.3 7 8.2l1.2 1.4 1.1-1 1.5 1.9z" fill="#ffffff" opacity="0.92" />
          <circle cx="6.5" cy="7.1" r="0.6" fill="#ffe08a" />
        </g>
      );
    case "zip":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#e8a33d" />
          <path d="M8 6.2v1.1M8 8.4v1.1M8 10.6v-.4" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      );
    case "pdf":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#d13438" />
          <path d="M6.3 9.4h3.4" stroke="#fff" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      );
    case "docx":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#2b579a" />
          <path d="M6.3 7.6h3.4M6.3 9.4h3.4" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      );
    case "xlsx":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#217346" />
          <path d="M8 6v4.6M5.2 8.3h5.6" stroke="#fff" strokeWidth="0.8" />
        </g>
      );
    case "pptx":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#d24726" />
          <circle cx="8" cy="8.3" r="1.3" fill="#fff" />
        </g>
      );
    case "mp3":
      return (
        <g fill="#744da9">
          <path d="M7 6.2v3.4a1.3 1.3 0 1 1-1-1.2V6.9l3.6-.9v2.6a1.3 1.3 0 1 1-1-1.2V5.6z" />
        </g>
      );
    case "mp4":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#1f4e79" />
          <path d="M7.4 7.2 9.6 8.3 7.4 9.4z" fill="#fff" />
        </g>
      );
    case "lnk":
      return (
        <g>
          <path d="M9.6 11.6h4v-4" fill="none" stroke="#0078d7" strokeWidth="1.4" />
          <path d="M13.4 7.6 9.2 11.8" stroke="#0078d7" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      );
    case "ttf":
      return (
        <g>
          <rect x="5.2" y="6" width="5.6" height="4.6" rx="0.4" fill="#333333" />
          <path d="M6.6 9.8 8 6.6l1.4 3.2M7.1 8.8h1.8" stroke="#fff" strokeWidth="0.9" strokeLinecap="round" fill="none" />
        </g>
      );
    default:
      return <g>{[6.4, 8.2, 10].map((y) => line(y))}</g>;
  }
}

const BADGE: Record<string, string> = {
  exe: "#2b7cd3",
  txt: "#8a8a8a",
  md: "#8a8a8a",
};

export function EntryIcon({ node, size = 16 }: { node: Node; size?: number }) {
  if (node.id === "recycle") {
    return (
      <span style={{ color: "var(--accent)" }}>
        <Ic name="bin" size={size} />
      </span>
    );
  }
  if (node.id === "network") {
    return (
      <span style={{ color: "#2b7cd3" }}>
        <Ic name="net" size={size} />
      </span>
    );
  }
  if (node.id === "thispc" || node.id === "quick" || node.id === "folders") {
    return (
      <span style={{ color: node.id === "quick" ? "#c8a02c" : "#2b7cd3" }}>
        <Ic name={node.id === "quick" ? "star" : node.id === "folders" ? "folderPlus" : "pc"} size={size} filled={node.id === "quick"} />
      </span>
    );
  }
  if (node.id === "c") {
    return (
      <span style={{ color: "#5b6b8c" }}>
        <Ic name="drive" size={size} />
      </span>
    );
  }
  if (node.id === "d") {
    return (
      <span style={{ color: "#5b6b8c" }}>
        <Ic name="disc" size={size} />
      </span>
    );
  }
  if (node.kind === "dir" && node.ext !== "zip") return <FolderIcon size={size} muted={!!node.hidden} />;
  return <Sheet size={size} badge={BADGE[node.ext ?? ""] ?? "transparent"} mark={marks(node.ext ?? "")} />;
}
