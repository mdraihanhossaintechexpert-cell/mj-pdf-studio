import { PDFDocument } from "pdf-lib";
import { readFileAsArrayBuffer } from "@/lib/utils/fileUtils";
import { isPngByBytes } from "@/lib/utils/imageUtils";

export async function imagesToPdf(
  files: File[],
  onProgress?: (done: number, total: number) => void
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const buffer = await readFileAsArrayBuffer(files[i]);
    const bytes = new Uint8Array(buffer);
    const png = isPngByBytes(bytes);

    const image = png
      ? await pdfDoc.embedPng(bytes)
      : await pdfDoc.embedJpg(bytes);

    const page = pdfDoc.addPage([image.width, image.height]);
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height,
    });

    onProgress?.(i + 1, files.length);
  }

  return pdfDoc.save();
}
