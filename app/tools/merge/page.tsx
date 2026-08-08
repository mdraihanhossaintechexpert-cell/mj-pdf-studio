"use client";

import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { FiCopy, FiArrowUp, FiArrowDown } from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";
import { ToolPageHeader } from "@/components/common/ToolPageHeader";
import { FileListItem } from "@/components/common/FileListItem";
import { useToast } from "@/context/ToastContext";
import { mergePdfs } from "@/lib/pdf/merge";
import { downloadUint8Array } from "@/lib/utils/downloadFile";
import { readFileAsArrayBuffer, isPdfFile } from "@/lib/utils/fileUtils";

interface QueuedFile {
  id: string;
  file: File;
}

export default function MergePdfPage() {
  const { showToast } = useToast();
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFiles = (accepted: File[]) => {
    const valid = accepted.filter(isPdfFile);
    if (valid.length !== accepted.length) {
      showToast("Some files were skipped — only PDF files are supported.", "error");
    }
    setFiles((prev) => [...prev, ...valid.map((file) => ({ id: uuidv4(), file }))]);
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const moveFile = (index: number, direction: "up" | "down") => {
    setFiles((prev) => {
      const next = [...prev];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      showToast("Add at least two PDF files to merge.", "error");
      return;
    }
    setIsProcessing(true);
    setProgress(0);
    try {
      const buffers = await Promise.all(
        files.map(async (f) => ({ bytes: await readFileAsArrayBuffer(f.file) }))
      );
      const merged = await mergePdfs(buffers, (done, total) =>
        setProgress((done / total) * 100)
      );
      downloadUint8Array(merged, "merged-document.pdf");
      showToast("PDFs merged successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to merge PDFs.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <ToolPageHeader
        icon={<FiCopy size={22} />}
        title="Merge PDF"
        description="Combine multiple PDF files into one document, in the order you choose."
      />

      <Dropzone
        onFilesAccepted={handleFiles}
        accept={{ "application/pdf": [".pdf"] }}
        multiple
        compact={files.length > 0}
        title="Drag & drop PDF files here"
        subtitle="or click to browse — add as many as you like"
      />

      {files.length > 0 && (
        <Card className="mt-6 flex flex-col gap-2.5 p-4">
          {files.map((f, index) => (
            <div key={f.id} className="flex items-center gap-2">
              <div className="flex flex-col gap-0.5">
                <button
                  onClick={() => moveFile(index, "up")}
                  disabled={index === 0}
                  className="rounded p-0.5 text-royal-400 hover:bg-royal-100 disabled:opacity-20 dark:hover:bg-white/10"
                  aria-label="Move up"
                >
                  <FiArrowUp size={13} />
                </button>
                <button
                  onClick={() => moveFile(index, "down")}
                  disabled={index === files.length - 1}
                  className="rounded p-0.5 text-royal-400 hover:bg-royal-100 disabled:opacity-20 dark:hover:bg-white/10"
                  aria-label="Move down"
                >
                  <FiArrowDown size={13} />
                </button>
              </div>
              <div className="flex-1">
                <FileListItem
                  name={f.file.name}
                  size={f.file.size}
                  index={index}
                  onRemove={() => removeFile(f.id)}
                />
              </div>
            </div>
          ))}
        </Card>
      )}

      {isProcessing && (
        <div className="mt-6">
          <ProgressBar progress={progress} label="Merging PDFs..." goldStyle />
        </div>
      )}

      <div className="mt-8 flex justify-center">
        <Button
          size="lg"
          variant="gold"
          onClick={handleMerge}
          isLoading={isProcessing}
          disabled={files.length < 2}
        >
          Merge {files.length > 1 ? `${files.length} PDFs` : "PDFs"}
        </Button>
      </div>
    </div>
  );
}
