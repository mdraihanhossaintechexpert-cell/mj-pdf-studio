"use client";

import { useState } from "react";
import { FiMinimize2 } from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";
import { ToolPageHeader } from "@/components/common/ToolPageHeader";
import { FileListItem } from "@/components/common/FileListItem";
import { useToast } from "@/context/ToastContext";
import {
  compressPdf,
  compressPdfToTargetSize,
  parseTargetSizeToBytes,
  CompressionLevel,
} from "@/lib/pdf/compress";
import { downloadUint8Array } from "@/lib/utils/downloadFile";
import {
  readFileAsArrayBuffer,
  isPdfFile,
  stripExtension,
  formatBytes,
} from "@/lib/utils/fileUtils";

type LevelChoice = CompressionLevel | "custom";
type SizeUnit = "MB" | "KB";

const LEVELS: { id: LevelChoice; label: string; desc: string }[] = [
  { id: "low", label: "Low", desc: "Best quality, smaller size reduction" },
  { id: "medium", label: "Medium", desc: "Balanced quality and file size" },
  { id: "high", label: "High", desc: "Smallest file, more compression" },
  { id: "custom", label: "Custom Size", desc: "Target a specific file size" },
];

interface ResultInfo {
  size: number;
  metTarget?: boolean;
  bestEffort?: boolean;
  usedOriginal?: boolean;
  targetBytes?: number;
}

export default function CompressPdfPage() {
  const { showToast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<LevelChoice>("medium");
  const [targetValue, setTargetValue] = useState("2");
  const [targetUnit, setTargetUnit] = useState<SizeUnit>("MB");
  const [targetError, setTargetError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ResultInfo | null>(null);

  const handleFiles = (accepted: File[]) => {
    const picked = accepted[0];
    if (!picked || !isPdfFile(picked)) {
      showToast("Please upload a valid PDF file.", "error");
      return;
    }
    setFile(picked);
    setResult(null);
  };

  const handleCompress = async () => {
    if (!file) return;

    if (level === "custom") {
      const { bytes: targetBytes, error } = parseTargetSizeToBytes(
        targetValue,
        targetUnit
      );
      if (error) {
        setTargetError(error);
        showToast(error, "error");
        return;
      }
      setTargetError(null);

      setIsProcessing(true);
      setProgress(0);
      setResult(null);
      try {
        const buffer = await readFileAsArrayBuffer(file);
        const outcome = await compressPdfToTargetSize(
          buffer,
          targetBytes,
          (attempt, maxAttempts) =>
            setProgress((attempt / maxAttempts) * 100)
        );
        setResult({
          size: outcome.achievedBytes,
          metTarget: outcome.metTarget,
          bestEffort: outcome.bestEffort,
          usedOriginal: outcome.usedOriginal,
          targetBytes: outcome.targetBytes,
        });
        downloadUint8Array(
          outcome.bytes,
          `${stripExtension(file.name)}-compressed.pdf`
        );
        if (outcome.usedOriginal) {
          showToast(
            "Compression wouldn't reduce this file further — original quality kept.",
            "info"
          );
        } else if (outcome.metTarget) {
          showToast("Target size reached successfully", "success");
        } else {
          showToast(
            "Couldn't fully reach that target — compressed as close as possible.",
            "info"
          );
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Failed to compress PDF.",
          "error"
        );
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setResult(null);
    try {
      const buffer = await readFileAsArrayBuffer(file);
      const compressed = await compressPdf(buffer, level, (done, total) =>
        setProgress((done / total) * 100)
      );
      setResult({ size: compressed.byteLength });
      downloadUint8Array(
        compressed,
        `${stripExtension(file.name)}-compressed.pdf`
      );
      showToast("PDF compressed successfully", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to compress PDF.",
        "error"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <ToolPageHeader
        icon={<FiMinimize2 size={22} />}
        title="Compress PDF"
        description="Shrink your PDF's file size by re-optimizing page content. Best for image-heavy and scanned documents."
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
              setResult(null);
            }}
          />

          <Card className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                onClick={() => setLevel(l.id)}
                className={`rounded-2xl border-2 p-4 text-left transition-all ${
                  level === l.id
                    ? "border-royal-500 bg-royal-50 dark:bg-white/5 shadow-royal-glow"
                    : "border-royal-100 dark:border-white/10 hover:border-royal-300"
                }`}
              >
                <p className="text-sm font-semibold text-royal-900 dark:text-white">
                  {l.label}
                </p>
                <p className="mt-1 text-xs text-royal-500 dark:text-royal-300">
                  {l.desc}
                </p>
              </button>
            ))}
          </Card>

          {level === "custom" && (
            <Card className="flex flex-col gap-2 p-4">
              <label className="text-xs font-semibold uppercase tracking-wide text-royal-400">
                Target File Size
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={targetValue}
                  onChange={(e) => {
                    setTargetValue(e.target.value);
                    if (targetError) setTargetError(null);
                  }}
                  placeholder="e.g. 2"
                  className="w-32 rounded-xl border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3 py-2 text-sm text-royal-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-royal-400"
                />
                <select
                  value={targetUnit}
                  onChange={(e) => setTargetUnit(e.target.value as SizeUnit)}
                  className="rounded-xl border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-3 py-2 text-sm text-royal-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-royal-400"
                >
                  <option value="MB">MB</option>
                  <option value="KB">KB</option>
                </select>
              </div>
              {targetError ? (
                <p className="text-xs font-medium text-red-500">{targetError}</p>
              ) : (
                <p className="text-[11px] text-royal-400">
                  We'll compress as close to this size as technically possible
                  without making the file larger than the original.
                </p>
              )}
            </Card>
          )}

          {isProcessing && (
            <ProgressBar
              progress={progress}
              label={level === "custom" ? "Searching for the best fit..." : "Compressing..."}
              goldStyle
            />
          )}

          {result && (
            <p className="text-center text-sm text-royal-500 dark:text-royal-300">
              Original: <strong>{formatBytes(file.size)}</strong> → Compressed:{" "}
              <strong className="text-gold-600">{formatBytes(result.size)}</strong>
              {level === "custom" && result.targetBytes !== undefined && (
                <>
                  <br />
                  <span className="text-xs">
                    {result.usedOriginal
                      ? "Compression wouldn't have helped, so the original file was kept."
                      : result.metTarget
                      ? `Target of ${formatBytes(result.targetBytes)} reached.`
                      : `Closest achievable to your ${formatBytes(result.targetBytes)} target.`}
                  </span>
                </>
              )}
            </p>
          )}

          <div className="flex justify-center">
            <Button
              size="lg"
              variant="gold"
              onClick={handleCompress}
              isLoading={isProcessing}
            >
              Compress PDF
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
