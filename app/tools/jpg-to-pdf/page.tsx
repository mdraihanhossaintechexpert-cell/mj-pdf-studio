"use client";

import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { FiFileText, FiArrowUp, FiArrowDown } from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";
import { ToolPageHeader } from "@/components/common/ToolPageHeader";
import { useToast } from "@/context/ToastContext";
import { imagesToPdf } from "@/lib/pdf/imageToPdf";
import { downloadUint8Array } from "@/lib/utils/downloadFile";
import { isImageFile, formatBytes } from "@/lib/utils/fileUtils";

interface QueuedImage {
  id: string;
  file: File;
  previewUrl: string;
}

export default function JpgToPdfPage() {
  const { showToast } = useToast();
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFiles = (accepted: File[]) => {
    const valid = accepted.filter(isImageFile);
    if (valid.length !== accepted.length) {
      showToast("Some files were skipped — only JPG/PNG images are supported.", "error");
    }
    setImages((prev) => [
      ...prev,
      ...valid.map((file) => ({
        id: uuidv4(),
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const moveImage = (index: number, direction: "up" | "down") => {
    setImages((prev) => {
      const next = [...prev];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleConvert = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    setProgress(0);
    try {
      const pdfBytes = await imagesToPdf(
        images.map((i) => i.file),
        (done, total) => setProgress((done / total) * 100)
      );
      downloadUint8Array(pdfBytes, "images-to-pdf.pdf");
      showToast("Images converted to PDF successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to convert images.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <ToolPageHeader
        icon={<FiFileText size={22} />}
        title="JPG to PDF"
        description="Convert one or more JPG or PNG images into a single PDF document."
      />

      <Dropzone
        onFilesAccepted={handleFiles}
        accept={{ "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"] }}
        multiple
        compact={images.length > 0}
        icon={<FiFileText size={28} />}
        title="Drag & drop images here"
        subtitle="JPG or PNG — add as many as you like"
      />

      {images.length > 0 && (
        <Card className="mt-6 grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
          {images.map((img, index) => (
            <div
              key={img.id}
              className="group relative overflow-hidden rounded-2xl border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.previewUrl}
                alt={img.file.name}
                className="aspect-square w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-royal-950/70 px-2 py-1 text-[10px] text-white">
                <span className="truncate">{formatBytes(img.file.size)}</span>
                <span>#{index + 1}</span>
              </div>
              <div className="absolute right-1 top-1 flex flex-col gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => moveImage(index, "up")}
                  className="rounded-md bg-royal-900/80 p-1 text-white hover:bg-royal-700"
                  aria-label="Move earlier"
                >
                  <FiArrowUp size={11} />
                </button>
                <button
                  onClick={() => moveImage(index, "down")}
                  className="rounded-md bg-royal-900/80 p-1 text-white hover:bg-royal-700"
                  aria-label="Move later"
                >
                  <FiArrowDown size={11} />
                </button>
                <button
                  onClick={() => removeImage(img.id)}
                  className="rounded-md bg-red-500/90 p-1 text-white hover:bg-red-600"
                  aria-label="Remove image"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {isProcessing && (
        <div className="mt-6">
          <ProgressBar progress={progress} label="Converting..." goldStyle />
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <Button
          size="lg"
          variant="gold"
          onClick={handleConvert}
          isLoading={isProcessing}
          disabled={images.length === 0}
        >
          Convert to PDF
        </Button>
      </div>
    </div>
  );
}
