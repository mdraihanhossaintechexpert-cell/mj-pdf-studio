"use client";

import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { FiScissors, FiPlus, FiX } from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";
import { ToolPageHeader } from "@/components/common/ToolPageHeader";
import { FileListItem } from "@/components/common/FileListItem";
import { useToast } from "@/context/ToastContext";
import { splitPdfByRanges, splitPdfEveryPage } from "@/lib/pdf/split";
import { getPdfPageCount } from "@/lib/pdf/pdfEngine";
import { downloadAsZip } from "@/lib/utils/zipUtils";
import { downloadUint8Array } from "@/lib/utils/downloadFile";
import { readFileAsArrayBuffer, isPdfFile, stripExtension } from "@/lib/utils/fileUtils";
import type { SplitRange } from "@/types/pdf";

type SplitMode = "ranges" | "everyPage";

export default function SplitPdfPage() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [mode, setMode] = useState<SplitMode>("ranges");
  const [ranges, setRanges] = useState<SplitRange[]>([
    { id: uuidv4(), from: 1, to: 1 },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFiles = async (accepted: File[]) => {
    const picked = accepted[0];
    if (!picked || !isPdfFile(picked)) {
      showToast("Please upload a valid PDF file.", "error");
      return;
    }
    setFile(picked);
    try {
      const buffer = await readFileAsArrayBuffer(picked);
      const count = await getPdfPageCount(buffer);
      setPageCount(count);
      setRanges([{ id: uuidv4(), from: 1, to: count }]);
    } catch {
      showToast("Could not read this PDF file.", "error");
    }
  };

  const addRange = () => {
    setRanges((prev) => [
      ...prev,
      { id: uuidv4(), from: 1, to: pageCount ?? 1 },
    ]);
  };

  const updateRange = (id: string, updates: Partial<SplitRange>) => {
    setRanges((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const removeRange = (id: string) => {
    setRanges((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSplit = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgress(10);
    try {
      const buffer = await readFileAsArrayBuffer(file);
      const results =
        mode === "everyPage"
          ? await splitPdfEveryPage(buffer)
          : await splitPdfByRanges(buffer, ranges);

      setProgress(80);
      const baseName = stripExtension(file.name);

      if (results.length === 1) {
        downloadUint8Array(results[0].bytes, `${baseName}-${results[0].rangeLabel}.pdf`);
      } else {
        await downloadAsZip(
          results.map((r) => ({
            name: `${baseName}-${r.rangeLabel}.pdf`,
            data: r.bytes,
          })),
          `${baseName}-split.zip`
        );
      }
      setProgress(100);
      showToast("PDF split successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to split PDF.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <ToolPageHeader
        icon={<FiScissors size={22} />}
        title="Split PDF"
        description="Extract specific page ranges or split every page into a separate file."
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
              setPageCount(null);
            }}
          />

          {pageCount && (
            <p className="text-center text-sm text-royal-500 dark:text-royal-300">
              This document has <strong>{pageCount}</strong> pages.
            </p>
          )}

          <div className="flex justify-center gap-2 rounded-full border border-royal-100 dark:border-white/10 bg-white/60 dark:bg-white/5 p-1">
            <ModeButton
              label="Custom ranges"
              active={mode === "ranges"}
              onClick={() => setMode("ranges")}
            />
            <ModeButton
              label="Split every page"
              active={mode === "everyPage"}
              onClick={() => setMode("everyPage")}
            />
          </div>

          {mode === "ranges" && (
            <Card className="flex flex-col gap-3 p-4">
              {ranges.map((range) => (
                <div key={range.id} className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-royal-500">
                    From
                    <input
                      type="number"
                      min={1}
                      max={pageCount ?? undefined}
                      value={range.from}
                      onChange={(e) =>
                        updateRange(range.id, {
                          from: parseInt(e.target.value, 10) || 1,
                        })
                      }
                      className="w-16 rounded-lg border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-2 py-1.5 text-sm text-royal-800 dark:text-white"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-royal-500">
                    To
                    <input
                      type="number"
                      min={1}
                      max={pageCount ?? undefined}
                      value={range.to}
                      onChange={(e) =>
                        updateRange(range.id, {
                          to: parseInt(e.target.value, 10) || 1,
                        })
                      }
                      className="w-16 rounded-lg border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-2 py-1.5 text-sm text-royal-800 dark:text-white"
                    />
                  </label>
                  <button
                    onClick={() => removeRange(range.id)}
                    disabled={ranges.length === 1}
                    className="ml-auto rounded-lg p-2 text-royal-400 hover:bg-red-100 hover:text-red-500 disabled:opacity-30 dark:hover:bg-red-500/20"
                    aria-label="Remove range"
                  >
                    <FiX size={15} />
                  </button>
                </div>
              ))}
              <button
                onClick={addRange}
                className="mt-1 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-royal-300 dark:border-white/20 py-2 text-xs font-semibold text-royal-500 hover:bg-royal-50 dark:hover:bg-white/5"
              >
                <FiPlus size={13} /> Add another range
              </button>
            </Card>
          )}

          {isProcessing && (
            <ProgressBar progress={progress} label="Processing..." goldStyle />
          )}

          <div className="flex justify-center">
            <Button
              size="lg"
              variant="gold"
              onClick={handleSplit}
              isLoading={isProcessing}
            >
              Split PDF
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ModeButton({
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
      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
        active
          ? "bg-royal-gradient text-white shadow-royal-glow"
          : "text-royal-500 hover:bg-royal-100/70 dark:text-royal-300 dark:hover:bg-white/10"
      }`}
    >
      {label}
    </button>
  );
}
