"use client";

import { useState } from "react";
import { FiImage } from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";
import { ToolPageHeader } from "@/components/common/ToolPageHeader";
import { FileListItem } from "@/components/common/FileListItem";
import { useToast } from "@/context/ToastContext";
import { convertPdfToImages, PdfToImageResult } from "@/lib/pdf/pdfToImage";
import { downloadAsZip } from "@/lib/utils/zipUtils";
import { downloadBlob } from "@/lib/utils/downloadFile";
import { readFileAsArrayBuffer, isPdfFile, stripExtension } from "@/lib/utils/fileUtils";

export default function PdfToJpgPage() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<"jpeg" | "png">("jpeg");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<PdfToImageResult[]>([]);

  const handleFiles = (accepted: File[]) => {
    const picked = accepted[0];
    if (!picked || !isPdfFile(picked)) {
      showToast("Please upload a valid PDF file.", "error");
      return;
    }
    setFile(picked);
    setResults([]);
  };

  const handleConvert = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(0);
    setResults([]);
    try {
      const buffer = await readFileAsArrayBuffer(file);
      const images = await convertPdfToImages(
        buffer,
        2,
        format,
        0.92,
        (done, total) => setProgress((done / total) * 100)
      );
      setResults(images);

      const ext = format === "jpeg" ? "jpg" : "png";
      const baseName = stripExtension(file.name);
      if (images.length === 1) {
        downloadBlob(images[0].blob, `${baseName}-page-1.${ext}`);
      } else {
        await downloadAsZip(
          images.map((img) => ({
            name: `${baseName}-page-${img.pageNumber}.${ext}`,
            data: img.blob,
          })),
          `${baseName}-images.zip`
        );
      }
      showToast("PDF converted to images successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to convert PDF.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <ToolPageHeader
        icon={<FiImage size={22} />}
        title="PDF to JPG"
        description="Export every page of your PDF as a high-quality image, bundled into a zip."
      />

      {!file ? (
        <Dropzone
          onFilesAccepted={handleFiles}
          accept={{ "application/pdf": [".pdf"] }}
          title="Drag & drop your PDF here"
          subtitle="or click to browse from your device"
        />
      ) : (
        <div className="flex flex-col gap-6">
          <FileListItem
            name={file.name}
            size={file.size}
            onRemove={() => {
              setFile(null);
              setResults([]);
            }}
          />

          <Card className="flex items-center justify-center gap-2 p-3">
            <FormatButton
              label="JPG"
              active={format === "jpeg"}
              onClick={() => setFormat("jpeg")}
            />
            <FormatButton
              label="PNG"
              active={format === "png"}
              onClick={() => setFormat("png")}
            />
          </Card>

          {isProcessing && (
            <ProgressBar progress={progress} label="Converting pages..." goldStyle />
          )}

          {results.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {results.slice(0, 8).map((r) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={r.pageNumber}
                  src={r.dataUrl}
                  alt={`Page ${r.pageNumber}`}
                  className="aspect-[3/4] w-full rounded-lg object-cover ring-1 ring-royal-100 dark:ring-white/10"
                />
              ))}
            </div>
          )}

          <div className="flex justify-center">
            <Button size="lg" variant="gold" onClick={handleConvert} isLoading={isProcessing}>
              Convert to {format === "jpeg" ? "JPG" : "PNG"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function FormatButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-5 py-1.5 text-xs font-semibold transition-colors ${
        active
          ? "bg-royal-gradient text-white shadow-royal-glow"
          : "text-royal-500 hover:bg-royal-100/70 dark:text-royal-300 dark:hover:bg-white/10"
      }`}
    >
      {label}
    </button>
  );
}
