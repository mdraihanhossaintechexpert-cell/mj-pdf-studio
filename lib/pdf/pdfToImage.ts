import { loadPdfDocument, renderPageToCanvas } from "@/lib/pdf/pdfRender";

export interface PdfToImageResult {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
}

export async function convertPdfToImages(
  sourceBytes: ArrayBuffer,
  scale = 2,
  format: "jpeg" | "png" = "jpeg",
  quality = 0.92,
  onProgress?: (done: number, total: number) => void
): Promise<PdfToImageResult[]> {
  const doc = await loadPdfDocument(sourceBytes);
  const total = doc.numPages;
  const results: PdfToImageResult[] = [];
  const mime = format === "png" ? "image/png" : "image/jpeg";

  for (let i = 1; i <= total; i++) {
    const { canvas } = await renderPageToCanvas(doc, i, scale);
    const dataUrl = canvas.toDataURL(mime, quality);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
        mime,
        quality
      );
    });
    results.push({ pageNumber: i, blob, dataUrl });
    onProgress?.(i, total);
  }

  return results;
}
