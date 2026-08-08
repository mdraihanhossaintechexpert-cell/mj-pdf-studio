import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
  PDFFont,
  PDFPage,
} from "pdf-lib";
import type {
  EditorDocumentState,
  AnyLayer,
  TextLayer,
  ImageLayer,
  HighlightLayer,
  DrawLayer,
} from "@/types/editor";
import { dataURLtoUint8Array } from "@/lib/utils/fileUtils";

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  const bigint = parseInt(
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean,
    16
  );
  return {
    r: ((bigint >> 16) & 255) / 255,
    g: ((bigint >> 8) & 255) / 255,
    b: (bigint & 255) / 255,
  };
}

async function pickFont(
  pdfDoc: PDFDocument,
  layer: TextLayer
): Promise<PDFFont> {
  const bold = layer.fontWeight === "bold";
  const italic = layer.fontStyle === "italic";

  let fontName: StandardFonts;

  if (layer.fontFamily === "Times-Roman") {
    if (bold && italic) fontName = StandardFonts.TimesRomanBoldItalic;
    else if (bold) fontName = StandardFonts.TimesRomanBold;
    else if (italic) fontName = StandardFonts.TimesRomanItalic;
    else fontName = StandardFonts.TimesRoman;
  } else if (layer.fontFamily === "Courier") {
    if (bold && italic) fontName = StandardFonts.CourierBoldOblique;
    else if (bold) fontName = StandardFonts.CourierBold;
    else if (italic) fontName = StandardFonts.CourierOblique;
    else fontName = StandardFonts.Courier;
  } else {
    if (bold && italic) fontName = StandardFonts.HelveticaBoldOblique;
    else if (bold) fontName = StandardFonts.HelveticaBold;
    else if (italic) fontName = StandardFonts.HelveticaOblique;
    else fontName = StandardFonts.Helvetica;
  }

  return pdfDoc.embedFont(fontName);
}

async function drawTextLayer(
  pdfDoc: PDFDocument,
  page: PDFPage,
  layer: TextLayer
): Promise<void> {
  const font = await pickFont(pdfDoc, layer);
  const { r, g, b } = hexToRgb(layer.color);
  const { height: pageHeight } = page.getSize();
  const lines = layer.text.split("\n");
  const lineHeight = layer.fontSize * 1.2;

  // Existing PDF text cannot be removed through pdf-lib's high-level API.
  // For extracted/original text layers we cover the old glyphs first, then
  // draw the editable value in the same location. Empty text therefore acts
  // as a true delete operation.
  if (layer.isOriginal) {
    page.drawRectangle({
      x: layer.x - 1,
      y: pageHeight - layer.y - Math.max(layer.height, lineHeight) + 1,
      width: Math.max(layer.width + 2, 4),
      height: Math.max(layer.height, lineHeight) + 2,
      color: rgb(1, 1, 1),
      opacity: 1,
    });
  }

  if (!layer.text) return;

  lines.forEach((line, idx) => {
    const textWidth = font.widthOfTextAtSize(line, layer.fontSize);
    let drawX = layer.x;
    if (layer.align === "center") drawX = layer.x + (layer.width - textWidth) / 2;
    if (layer.align === "right") drawX = layer.x + (layer.width - textWidth);

    const drawY =
      pageHeight - layer.y - layer.fontSize - idx * lineHeight;

    page.drawText(line, {
      x: drawX,
      y: drawY,
      size: layer.fontSize,
      font,
      color: rgb(r, g, b),
      opacity: layer.opacity,
      rotate: degrees(layer.rotation),
    });
  });
}

async function drawImageLayer(
  pdfDoc: PDFDocument,
  page: PDFPage,
  layer: ImageLayer
): Promise<void> {
  const { height: pageHeight } = page.getSize();
  const bytes = dataURLtoUint8Array(layer.src);
  const isPng = layer.src.startsWith("data:image/png");
  const embedded = isPng
    ? await pdfDoc.embedPng(bytes)
    : await pdfDoc.embedJpg(bytes);

  page.drawImage(embedded, {
    x: layer.x,
    y: pageHeight - layer.y - layer.height,
    width: layer.width,
    height: layer.height,
    opacity: layer.opacity,
    rotate: degrees(layer.rotation),
  });
}

async function drawHighlightLayer(
  page: PDFPage,
  layer: HighlightLayer
): Promise<void> {
  const { height: pageHeight } = page.getSize();
  const { r, g, b } = hexToRgb(layer.color);
  page.drawRectangle({
    x: layer.x,
    y: pageHeight - layer.y - layer.height,
    width: layer.width,
    height: layer.height,
    color: rgb(r, g, b),
    opacity: layer.opacity * 0.45,
    rotate: degrees(layer.rotation),
  });
}

async function drawDrawLayer(page: PDFPage, layer: DrawLayer): Promise<void> {
  const { height: pageHeight } = page.getSize();
  const { r, g, b } = hexToRgb(layer.color);
  if (layer.points.length < 2) return;

  for (let i = 0; i < layer.points.length - 1; i++) {
    const p1 = layer.points[i];
    const p2 = layer.points[i + 1];
    page.drawLine({
      start: { x: layer.x + p1.x, y: pageHeight - (layer.y + p1.y) },
      end: { x: layer.x + p2.x, y: pageHeight - (layer.y + p2.y) },
      thickness: layer.strokeWidth,
      color: rgb(r, g, b),
      opacity: layer.opacity,
      lineCap: 1,
    });
  }
}

export async function buildExportedPdf(
  originalBytes: ArrayBuffer,
  state: EditorDocumentState
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(originalBytes);
  const outDoc = await PDFDocument.create();

  const activePages = state.pages.filter((p) => !p.deleted);

  const copiedPages = await outDoc.copyPages(
    srcDoc,
    activePages.map((p) => p.originalIndex)
  );

  const pageIdToNewIndex = new Map<string, number>();
  activePages.forEach((pageState, i) => {
    const page = copiedPages[i];
    outDoc.addPage(page);
    const totalRotation = (page.getRotation().angle + pageState.rotation) % 360;
    page.setRotation(degrees(totalRotation));
    pageIdToNewIndex.set(pageState.id, i);
  });

  const layersByPageId = new Map<string, AnyLayer[]>();
  for (const layer of state.layers) {
    if (!layer.visible) continue;
    const pageState = state.pages[layer.pageIndex];
    if (!pageState || pageState.deleted) continue;
    const list = layersByPageId.get(pageState.id) ?? [];
    list.push(layer);
    layersByPageId.set(pageState.id, list);
  }

  for (const pageState of activePages) {
    const newIndex = pageIdToNewIndex.get(pageState.id);
    if (newIndex === undefined) continue;
    const page = outDoc.getPage(newIndex);
    const layers = (layersByPageId.get(pageState.id) ?? []).sort(
      (a, b) => a.zIndex - b.zIndex
    );

    for (const layer of layers) {
      if (layer.type === "text") await drawTextLayer(outDoc, page, layer);
      else if (layer.type === "image") await drawImageLayer(outDoc, page, layer);
      else if (layer.type === "highlight") await drawHighlightLayer(page, layer);
      else if (layer.type === "draw") await drawDrawLayer(page, layer);
    }
  }

  return outDoc.save();
}

export async function getPdfPageCount(bytes: ArrayBuffer): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}
