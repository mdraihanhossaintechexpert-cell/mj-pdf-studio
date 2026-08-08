"use client";

import { useEffect, useState } from "react";
import { FiCrop } from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ToolPageHeader } from "@/components/common/ToolPageHeader";
import { FileListItem } from "@/components/common/FileListItem";
import { useToast } from "@/context/ToastContext";
import { resizeImageFile, getImageDimensions } from "@/lib/utils/imageUtils";
import { downloadBlob } from "@/lib/utils/downloadFile";
import { isImageFile, stripExtension } from "@/lib/utils/fileUtils";

export default function ImageResizePage() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width: number; height: number } | null>(null);
  const [width, setWidth] = useState<number>(800);
  const [height, setHeight] = useState<number>(600);
  const [maintainAspect, setMaintainAspect] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFiles = async (accepted: File[]) => {
    const picked = accepted[0];
    if (!picked || !isImageFile(picked)) {
      showToast("Please upload a valid image file.", "error");
      return;
    }
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
    const dims = await getImageDimensions(picked);
    setOriginalDims(dims);
    setWidth(dims.width);
    setHeight(dims.height);
  };

  useEffect(() => {
    if (!maintainAspect || !originalDims) return;
    // keep ratio in sync when toggled on
    const ratio = originalDims.width / originalDims.height;
    setHeight(Math.round(width / ratio));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maintainAspect]);

  const onWidthChange = (value: number) => {
    setWidth(value);
    if (maintainAspect && originalDims) {
      const ratio = originalDims.width / originalDims.height;
      setHeight(Math.round(value / ratio));
    }
  };

  const onHeightChange = (value: number) => {
    setHeight(value);
    if (maintainAspect && originalDims) {
      const ratio = originalDims.width / originalDims.height;
      setWidth(Math.round(value * ratio));
    }
  };

  const handleResize = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const blob = await resizeImageFile(file, {
        width,
        height,
        maintainAspect,
        format: file.type === "image/png" ? "image/png" : "image/jpeg",
        quality: 0.92,
      });
      downloadBlob(blob, `${stripExtension(file.name)}-resized.${file.type === "image/png" ? "png" : "jpg"}`);
      showToast("Image resized successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to resize image.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <ToolPageHeader
        icon={<FiCrop size={22} />}
        title="Image Resize"
        description="Resize any image to exact dimensions, with optional aspect-ratio lock."
      />

      {!file ? (
        <Dropzone
          onFilesAccepted={handleFiles}
          accept={{ "image/*": [".jpg", ".jpeg", ".png", ".webp"] }}
          title="Drag & drop an image here"
          subtitle="or click to browse from your device"
        />
      ) : (
        <div className="flex flex-col gap-6">
          <FileListItem
            name={file.name}
            size={file.size}
            onRemove={() => {
              setFile(null);
              setPreviewUrl(null);
              setOriginalDims(null);
            }}
          />

          {previewUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Preview"
              className="mx-auto max-h-64 rounded-2xl object-contain shadow-glass"
            />
          )}

          <Card className="flex flex-col gap-4 p-4">
            {originalDims && (
              <p className="text-xs text-royal-400">
                Original size: {originalDims.width} × {originalDims.height}px
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-royal-500">Width (px)</span>
                <input
                  type="number"
                  value={width}
                  onChange={(e) => onWidthChange(parseInt(e.target.value, 10) || 0)}
                  className="rounded-lg border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3 py-2 text-sm text-royal-800 dark:text-white"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-royal-500">Height (px)</span>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => onHeightChange(parseInt(e.target.value, 10) || 0)}
                  className="rounded-lg border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3 py-2 text-sm text-royal-800 dark:text-white"
                />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs text-royal-500 dark:text-royal-300">
              <input
                type="checkbox"
                checked={maintainAspect}
                onChange={(e) => setMaintainAspect(e.target.checked)}
                className="accent-royal-600"
              />
              Maintain aspect ratio
            </label>
          </Card>

          <div className="flex justify-center">
            <Button size="lg" variant="gold" onClick={handleResize} isLoading={isProcessing}>
              Resize & Download
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
