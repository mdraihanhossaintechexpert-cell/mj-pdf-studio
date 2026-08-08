"use client";

import { useState } from "react";
import { FiZap } from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ToolPageHeader } from "@/components/common/ToolPageHeader";
import { useToast } from "@/context/ToastContext";
import { compressImageFile } from "@/lib/utils/imageUtils";
import { downloadBlob } from "@/lib/utils/downloadFile";
import { downloadAsZip } from "@/lib/utils/zipUtils";
import { isImageFile, formatBytes, stripExtension } from "@/lib/utils/fileUtils";

interface ResultItem {
  name: string;
  originalSize: number;
  compressedSize: number;
  blob: Blob;
  previewUrl: string;
}

export default function ImageCompressPage() {
  const { showToast } = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(0.7);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<ResultItem[]>([]);

  const handleFiles = (accepted: File[]) => {
    const valid = accepted.filter(isImageFile);
    if (valid.length !== accepted.length) {
      showToast("Some files were skipped — only images are supported.", "error");
    }
    setFiles((prev) => [...prev, ...valid]);
    setResults([]);
  };

  const handleCompress = async () => {
    if (files.length === 0) return;
    setIsProcessing(true);
    try {
      const compressed: ResultItem[] = [];
      for (const file of files) {
        const blob = await compressImageFile(file, quality);
        compressed.push({
          name: file.name,
          originalSize: file.size,
          compressedSize: blob.size,
          blob,
          previewUrl: URL.createObjectURL(blob),
        });
      }
      setResults(compressed);

      if (compressed.length === 1) {
        downloadBlob(compressed[0].blob, `${stripExtension(compressed[0].name)}-compressed.jpg`);
      } else {
        await downloadAsZip(
          compressed.map((r) => ({
            name: `${stripExtension(r.name)}-compressed.jpg`,
            data: r.blob,
          })),
          "compressed-images.zip"
        );
      }
      showToast("Images compressed successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to compress images.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const totalOriginal = results.reduce((sum, r) => sum + r.originalSize, 0);
  const totalCompressed = results.reduce((sum, r) => sum + r.compressedSize, 0);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <ToolPageHeader
        icon={<FiZap size={22} />}
        title="Image Compressor"
        description="Reduce image file sizes while keeping great visual quality — perfect for web and email."
      />

      <Dropzone
        onFilesAccepted={handleFiles}
        accept={{ "image/*": [".jpg", ".jpeg", ".png", ".webp"] }}
        multiple
        compact={files.length > 0}
        title="Drag & drop images here"
        subtitle="or click to browse — add as many as you like"
      />

      {files.length > 0 && (
        <Card className="mt-6 flex flex-col gap-4 p-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-royal-600 dark:text-royal-200">
              <span>Compression quality</span>
              <span>{Math.round(quality * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.95}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(parseFloat(e.target.value))}
              className="w-full accent-gold-500"
            />
            <p className="mt-1 text-[11px] text-royal-400">
              Lower quality = smaller file size, more compression.
            </p>
          </div>
          <p className="text-xs text-royal-500 dark:text-royal-300">
            {files.length} image{files.length > 1 ? "s" : ""} selected
          </p>
        </Card>
      )}

      {results.length > 0 && (
        <div className="mt-6 text-center text-sm text-royal-500 dark:text-royal-300">
          Total: <strong>{formatBytes(totalOriginal)}</strong> →{" "}
          <strong className="text-gold-600">{formatBytes(totalCompressed)}</strong>
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <Button
          size="lg"
          variant="gold"
          onClick={handleCompress}
          isLoading={isProcessing}
          disabled={files.length === 0}
        >
          Compress {files.length > 1 ? `${files.length} Images` : "Image"}
        </Button>
      </div>
    </div>
  );
}
