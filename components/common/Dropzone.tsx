"use client";

import { ReactNode } from "react";
import { Accept } from "react-dropzone";
import { FiUploadCloud } from "react-icons/fi";
import { motion } from "framer-motion";
import { useDropzoneUpload } from "@/hooks/useDropzoneUpload";
import { cn } from "@/lib/utils/cn";

interface DropzoneProps {
  onFilesAccepted: (files: File[]) => void;
  accept?: Accept;
  multiple?: boolean;
  maxSizeBytes?: number;
  title?: string;
  subtitle?: string;
  icon?: ReactNode;
  compact?: boolean;
}

export function Dropzone({
  onFilesAccepted,
  accept,
  multiple = false,
  maxSizeBytes,
  title = "Drag & drop your file here",
  subtitle = "or click to browse from your device",
  icon,
  compact = false,
}: DropzoneProps) {
  const { getRootProps, getInputProps, isDragActive, error } =
    useDropzoneUpload({ accept, multiple, maxSizeBytes, onFilesAccepted });

  return (
    <div>
      <div
        {...getRootProps()}
        className={cn(
          "group relative cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed transition-all duration-300",
          "flex flex-col items-center justify-center text-center",
          compact ? "p-8" : "p-14",
          isDragActive
            ? "border-gold-400 bg-gold-50/50 dark:bg-gold-500/10 scale-[1.01]"
            : "border-royal-200 dark:border-white/15 bg-white/50 dark:bg-white/5 hover:border-royal-400 hover:bg-royal-50/50 dark:hover:bg-white/10"
        )}
      >
        <input {...getInputProps()} />
        <motion.div
          animate={{ y: isDragActive ? -6 : 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className="flex h-16 w-16 items-center justify-center rounded-2xl bg-royal-gradient text-gold-300 shadow-royal-glow"
        >
          {icon ?? <FiUploadCloud size={28} />}
        </motion.div>
        <p className="mt-5 font-display text-lg font-semibold text-royal-900 dark:text-white">
          {title}
        </p>
        <p className="mt-1 text-sm text-royal-500 dark:text-royal-300">
          {subtitle}
        </p>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-royal-500/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      {error && (
        <p className="mt-2 text-sm font-medium text-red-500">{error}</p>
      )}
    </div>
  );
}
