import * as pdfjsLib from "pdfjs-dist";

type PDFDocumentProxy = pdfjsLib.PDFDocumentProxy;
type PDFPageProxy = pdfjsLib.PDFPageProxy;

let workerConfigured = false;

function configureWorker(): void {
  if (workerConfigured) return;
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  workerConfigured = true;
}

export async function loadPdfDocument(
  data: ArrayBuffer | Uint8Array
): Promise<PDFDocumentProxy> {
  configureWorker();
  const bytes =
    data instanceof Uint8Array ? data.slice() : new Uint8Array(data.slice(0));
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  return loadingTask.promise;
}

export async function getPage(
  doc: PDFDocumentProxy,
  pageNumber: number
): Promise<PDFPageProxy> {
  return doc.getPage(pageNumber);
}

export interface RenderResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export async function renderPageToCanvas(
  doc: PDFDocumentProxy,
  pageNumber: number,
  scale: number,
  extraRotation = 0
): Promise<RenderResult> {
  const page = await getPage(doc, pageNumber);
  const baseRotation = page.rotate ?? 0;
  const viewport = page.getViewport({
    scale,
    rotation: (baseRotation + extraRotation) % 360,
  });
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to acquire 2D canvas context");

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  const renderTask = page.render({
    canvasContext: context,
    viewport,
    canvas,
  });
  await renderTask.promise;

  return { canvas, width: viewport.width, height: viewport.height };
}


export interface ExtractedTextLayerData {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
}

/**
 * Extract visible PDF text with coordinates in the same top-left coordinate
 * system used by the editor canvas. This is intentionally lightweight: it
 * preserves individual PDF text runs so they can be edited as layers.
 */
export async function extractPageText(
  doc: PDFDocumentProxy,
  pageNumber: number
): Promise<ExtractedTextLayerData[]> {
  const page = await getPage(doc, pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const textContent = await page.getTextContent();
  const results: ExtractedTextLayerData[] = [];

  for (const rawItem of textContent.items) {
    if (!("str" in rawItem) || !("transform" in rawItem)) continue;
    const text = String(rawItem.str ?? "");
    if (!text.trim()) continue;

    const transform = rawItem.transform as number[];
    const a = transform[0] ?? 1;
    const b = transform[1] ?? 0;
    const d = transform[3] ?? 1;
    const x = transform[4] ?? 0;
    const baselineY = transform[5] ?? 0;
    const fontSize = Math.max(6, Math.abs(d) || Math.hypot(a, b) || rawItem.height || 12);
    const width = Math.max(4, Math.abs(rawItem.width) || fontSize * Math.max(1, text.length * 0.45));
    const height = Math.max(fontSize * 1.2, Math.abs(rawItem.height) || fontSize * 1.2);
    const y = Math.max(0, viewport.height - baselineY - fontSize);

    const style = rawItem.fontName
      ? textContent.styles?.[rawItem.fontName]
      : undefined;
    const family = String(style?.fontFamily ?? "").toLowerCase();

    let fontFamily = "Helvetica";
    if (family.includes("times") || family.includes("serif")) fontFamily = "Times-Roman";
    else if (family.includes("courier") || family.includes("mono")) fontFamily = "Courier";

    results.push({
      text,
      x,
      y,
      width,
      height,
      fontSize,
      fontFamily,
      fontWeight: /bold/i.test(family) ? "bold" : "normal",
      fontStyle: /italic|oblique/i.test(family) ? "italic" : "normal",
    });
  }

  return results;
}

export async function renderPageToDataUrl(
  doc: PDFDocumentProxy,
  pageNumber: number,
  scale: number,
  quality = 0.85
): Promise<string> {
  const { canvas } = await renderPageToCanvas(doc, pageNumber, scale);
  return canvas.toDataURL("image/jpeg", quality);
}

export async function getPageDimensions(
  doc: PDFDocumentProxy,
  pageNumber: number
): Promise<{ width: number; height: number }> {
  const page = await getPage(doc, pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  return { width: viewport.width, height: viewport.height };
}

export async function renderAllThumbnails(
  doc: PDFDocumentProxy,
  scale = 0.25,
  onProgress?: (done: number, total: number) => void
): Promise<string[]> {
  const total = doc.numPages;
  const results: string[] = [];
  for (let i = 1; i <= total; i++) {
    const dataUrl = await renderPageToDataUrl(doc, i, scale, 0.7);
    results.push(dataUrl);
    onProgress?.(i, total);
  }
  return results;
}
