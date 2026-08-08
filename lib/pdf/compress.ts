import { PDFDocument } from "pdf-lib";
import { loadPdfDocument, renderPageToCanvas } from "@/lib/pdf/pdfRender";
import { dataURLtoUint8Array } from "@/lib/utils/fileUtils";

export type CompressionLevel = "low" | "medium" | "high";

const LEVEL_SETTINGS: Record<
  CompressionLevel,
  { scale: number; quality: number }
> = {
  low: { scale: 1.5, quality: 0.85 },
  medium: { scale: 1.1, quality: 0.65 },
  high: { scale: 0.8, quality: 0.45 },
};

async function compressAtSettings(
  doc: Awaited<ReturnType<typeof loadPdfDocument>>,
  scale: number,
  quality: number,
  onProgress?: (done: number, total: number) => void
): Promise<Uint8Array> {
  const outDoc = await PDFDocument.create();
  const total = doc.numPages;

  for (let i = 1; i <= total; i++) {
    const { canvas } = await renderPageToCanvas(doc, i, scale);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const bytes = dataURLtoUint8Array(dataUrl);

    const jpgImage = await outDoc.embedJpg(bytes);
    const page = outDoc.addPage([jpgImage.width, jpgImage.height]);
    page.drawImage(jpgImage, {
      x: 0,
      y: 0,
      width: jpgImage.width,
      height: jpgImage.height,
    });

    onProgress?.(i, total);
  }

  return outDoc.save();
}

export async function compressPdf(
  sourceBytes: ArrayBuffer,
  level: CompressionLevel,
  onProgress?: (done: number, total: number) => void
): Promise<Uint8Array> {
  const settings = LEVEL_SETTINGS[level];
  const doc = await loadPdfDocument(sourceBytes);
  return compressAtSettings(doc, settings.scale, settings.quality, onProgress);
}

// ---------------------------------------------------------------------------
// Custom target-size compression
// ---------------------------------------------------------------------------

export interface TargetSizeResult {
  bytes: Uint8Array;
  achievedBytes: number;
  targetBytes: number;
  metTarget: boolean;
  /** true if the target was so small it couldn't be reached; bytes is the smallest we could produce */
  bestEffort: boolean;
  /** true if compression would not have helped, so the original file was returned unchanged */
  usedOriginal: boolean;
}

const TARGET_SCALE_TIERS = [1.3, 0.9, 0.6];
const MIN_QUALITY = 0.12;
const MAX_QUALITY = 0.92;
const MAX_ITERATIONS_PER_TIER = 4;
const CLOSE_ENOUGH_RATIO = 0.03; // stop early once within 3% under target

export async function compressPdfToTargetSize(
  sourceBytes: ArrayBuffer,
  targetBytes: number,
  onProgress?: (attempt: number, maxAttempts: number) => void
): Promise<TargetSizeResult> {
  const doc = await loadPdfDocument(sourceBytes);
  const originalSize = sourceBytes.byteLength;
  const maxAttempts = TARGET_SCALE_TIERS.length * MAX_ITERATIONS_PER_TIER;
  let attempt = 0;

  let overallSmallest: { bytes: Uint8Array; size: number } | null = null;
  let bestWithinTarget: { bytes: Uint8Array; size: number } | null = null;

  tierLoop: for (const scale of TARGET_SCALE_TIERS) {
    let lo = MIN_QUALITY;
    let hi = MAX_QUALITY;
    let bestAtTier: { bytes: Uint8Array; size: number } | null = null;

    for (let iter = 0; iter < MAX_ITERATIONS_PER_TIER; iter++) {
      attempt += 1;
      const quality = (lo + hi) / 2;
      const bytes = await compressAtSettings(doc, scale, quality);
      const size = bytes.byteLength;
      onProgress?.(attempt, maxAttempts);

      if (!overallSmallest || size < overallSmallest.size) {
        overallSmallest = { bytes, size };
      }

      if (size <= targetBytes) {
        bestAtTier = { bytes, size };
        // Close enough — stop refining this tier early to save time.
        if (size >= targetBytes * (1 - CLOSE_ENOUGH_RATIO)) break;
        lo = quality; // try to raise quality further while staying under target
      } else {
        hi = quality; // still too big — reduce quality
      }
    }

    if (bestAtTier) {
      bestWithinTarget = bestAtTier;
      break tierLoop; // a higher scale tier that meets target beats a smaller one
    }
  }

  const metTarget = bestWithinTarget !== null;
  const chosen = bestWithinTarget ?? overallSmallest;

  if (!chosen) {
    // Should not happen (doc has at least one page), but guard anyway.
    return {
      bytes: new Uint8Array(sourceBytes),
      achievedBytes: originalSize,
      targetBytes,
      metTarget: false,
      bestEffort: true,
      usedOriginal: true,
    };
  }

  // Never hand back a "compressed" file that's larger than the original.
  if (chosen.size >= originalSize) {
    return {
      bytes: new Uint8Array(sourceBytes),
      achievedBytes: originalSize,
      targetBytes,
      metTarget: originalSize <= targetBytes,
      bestEffort: false,
      usedOriginal: true,
    };
  }

  return {
    bytes: chosen.bytes,
    achievedBytes: chosen.size,
    targetBytes,
    metTarget,
    bestEffort: !metTarget,
    usedOriginal: false,
  };
}

export function parseTargetSizeToBytes(
  value: string,
  unit: "MB" | "KB"
): { bytes: number; error: string | null } {
  const trimmed = value.trim();
  if (trimmed === "") {
    return { bytes: 0, error: "Please enter a target file size." };
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || Number.isNaN(numeric)) {
    return { bytes: 0, error: "Please enter a valid number." };
  }
  if (numeric <= 0) {
    return { bytes: 0, error: "Target size must be greater than 0." };
  }
  if (unit !== "MB" && unit !== "KB") {
    return { bytes: 0, error: "Unsupported unit — use MB or KB." };
  }

  const bytes = unit === "MB" ? numeric * 1024 * 1024 : numeric * 1024;

  // A single rasterized page rarely goes below ~8KB without becoming unusable.
  const MIN_REASONABLE_BYTES = 8 * 1024;
  if (bytes < MIN_REASONABLE_BYTES) {
    return {
      bytes,
      error: "That target is too small to produce a usable PDF — try a larger size.",
    };
  }

  return { bytes, error: null };
}

