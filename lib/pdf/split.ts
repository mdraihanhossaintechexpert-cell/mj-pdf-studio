import { PDFDocument } from "pdf-lib";
import type { SplitRange } from "@/types/pdf";

export interface SplitResult {
  rangeLabel: string;
  bytes: Uint8Array;
}

export async function splitPdfByRanges(
  sourceBytes: ArrayBuffer,
  ranges: SplitRange[]
): Promise<SplitResult[]> {
  const srcDoc = await PDFDocument.load(sourceBytes);
  const pageCount = srcDoc.getPageCount();
  const results: SplitResult[] = [];

  for (const range of ranges) {
    const from = Math.max(1, Math.min(range.from, pageCount));
    const to = Math.max(from, Math.min(range.to, pageCount));
    const indices: number[] = [];
    for (let i = from - 1; i <= to - 1; i++) indices.push(i);

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(srcDoc, indices);
    copied.forEach((p) => outDoc.addPage(p));
    const bytes = await outDoc.save();

    results.push({
      rangeLabel: from === to ? `page-${from}` : `pages-${from}-${to}`,
      bytes,
    });
  }

  return results;
}

export async function splitPdfEveryPage(
  sourceBytes: ArrayBuffer
): Promise<SplitResult[]> {
  const srcDoc = await PDFDocument.load(sourceBytes);
  const pageCount = srcDoc.getPageCount();
  const results: SplitResult[] = [];

  for (let i = 0; i < pageCount; i++) {
    const outDoc = await PDFDocument.create();
    const [copied] = await outDoc.copyPages(srcDoc, [i]);
    outDoc.addPage(copied);
    const bytes = await outDoc.save();
    results.push({ rangeLabel: `page-${i + 1}`, bytes });
  }

  return results;
}
