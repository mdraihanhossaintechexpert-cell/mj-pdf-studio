export interface UploadedFile {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl?: string;
}

export interface PdfMeta {
  pageCount: number;
  fileName: string;
  fileSizeBytes: number;
}

export interface RenderedPage {
  pageIndex: number;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface SplitRange {
  id: string;
  from: number;
  to: number;
}

export interface ToolCardData {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: string;
  accent: "royal" | "gold";
}

export interface CompressionResult {
  originalSize: number;
  compressedSize: number;
  blob: Blob;
}
