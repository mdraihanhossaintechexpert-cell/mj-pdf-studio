export type ToolType =
  | "select"
  | "text"
  | "image"
  | "highlight"
  | "draw"
  | "eraser"
  | "none";

export type LayerType = "text" | "image" | "highlight" | "draw";

export interface BaseLayer {
  id: string;
  type: LayerType;
  pageIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  zIndex: number;
  locked: boolean;
  visible: boolean;
}

export interface TextLayer extends BaseLayer {
  type: "text";
  text: string;
  fontSize: number;
  color: string;
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
  fontFamily: string;
  align: "left" | "center" | "right";
  /** True when this layer came from text already present in the source PDF. */
  isOriginal?: boolean;
}

export interface ImageLayer extends BaseLayer {
  type: "image";
  src: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface HighlightLayer extends BaseLayer {
  type: "highlight";
  color: string;
}

export interface DrawLayer extends BaseLayer {
  type: "draw";
  points: { x: number; y: number }[];
  color: string;
  strokeWidth: number;
}

export type AnyLayer = TextLayer | ImageLayer | HighlightLayer | DrawLayer;

export type LayerUpdate =
  | Partial<TextLayer>
  | Partial<ImageLayer>
  | Partial<HighlightLayer>
  | Partial<DrawLayer>;

export interface PageState {
  id: string;
  originalIndex: number;
  rotation: number;
  deleted: boolean;
  width: number;
  height: number;
}

export interface EditorDocumentState {
  fileName: string;
  pages: PageState[];
  layers: AnyLayer[];
}

export interface HistorySnapshot {
  state: EditorDocumentState;
  timestamp: number;
}

export type SidebarTab = "pages" | "layers" | "properties";

export interface ViewportState {
  zoom: number;
  fitWidth: boolean;
  currentPage: number;
}
