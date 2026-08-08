import { PDFDocument } from "pdf-lib";

export async function mergePdfs(
  files: { bytes: ArrayBuffer }[],
  onProgress?: (done: number, total: number) => void
): Promise<Uint8Array> {
  const mergedDoc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const srcDoc = await PDFDocument.load(files[i].bytes);
    const copiedPages = await mergedDoc.copyPages(
      srcDoc,
      srcDoc.getPageIndices()
    );
    copiedPages.forEach((page) => mergedDoc.addPage(page));
    onProgress?.(i + 1, files.length);
  }

  return mergedDoc.save();
}
