import type { Node } from "./fs";

export type ViewMode = "details" | "grid" | "list" | "cards";
export type SortKey = "name" | "size" | "modified" | "type";
export type SortDir = "asc" | "desc";

export interface Sort {
  key: SortKey;
  dir: SortDir;
}

export interface Pane {
  location: string;
  history: string[];
  hindex: number;
  sel: string[];
  anchor: string | null;
  sort: Sort;
}

export interface Tab {
  id: string;
  panes: Pane[];
  active: number;
  view: ViewMode;
  preview: boolean;
  dual: boolean;
}

export interface CtxMenu {
  x: number;
  y: number;
  target: string | null;
  area: "row" | "bg" | "nav";
}

export interface Clip {
  mode: "cut" | "copy";
  ids: string[];
  from: string;
}

export interface Toast {
  id: number;
  text: string;
  action?: string;
  actionKind?: "undo" | "restore" | "none";
}

export interface Snapshot {
  label: string;
  nodes: Record<string, Node>;
  location: string;
}

export const newPane = (location: string): Pane => ({
  location,
  history: [location],
  hindex: 0,
  sel: [],
  anchor: null,
  sort: { key: "name", dir: "asc" },
});

export const newTab = (location: string): Tab => ({
  id: `t${Math.random().toString(36).slice(2, 9)}`,
  panes: [newPane(location)],
  active: 0,
  view: "details",
  preview: true,
  dual: false,
});
