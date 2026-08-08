"use client";

import { FiFile, FiX } from "react-icons/fi";
import { formatBytes } from "@/lib/utils/fileUtils";

interface FileListItemProps {
  name: string;
  size: number;
  onRemove?: () => void;
  index?: number;
}

export function FileListItem({ name, size, onRemove, index }: FileListItemProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-4 py-3">
      {typeof index === "number" && (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-royal-100 dark:bg-white/10 text-[11px] font-bold text-royal-600 dark:text-royal-200">
          {index + 1}
        </span>
      )}
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-royal-50 dark:bg-white/10 text-royal-500 dark:text-royal-200">
        <FiFile size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-royal-800 dark:text-royal-100">
          {name}
        </p>
        <p className="text-xs text-royal-400">{formatBytes(size)}</p>
      </div>
      {onRemove && (
        <button
          onClick={onRemove}
          className="rounded-lg p-1.5 text-royal-400 hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-500/20"
          aria-label={`Remove ${name}`}
        >
          <FiX size={15} />
        </button>
      )}
    </div>
  );
}
