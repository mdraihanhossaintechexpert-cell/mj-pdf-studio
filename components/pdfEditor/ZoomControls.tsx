"use client";

import { FiZoomIn, FiZoomOut, FiMaximize2 } from "react-icons/fi";
import { useZoom } from "@/hooks/useZoom";

export function ZoomControls() {
  const { zoomIn, zoomOut, fitToWidth, zoomPercentage, fitWidth } = useZoom();

  return (
    <div className="flex items-center gap-1 rounded-xl border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 p-1">
      <button
        onClick={zoomOut}
        className="rounded-lg p-2 text-royal-600 hover:bg-royal-100 dark:text-royal-200 dark:hover:bg-white/10"
        aria-label="Zoom out"
        title="Zoom out"
      >
        <FiZoomOut size={16} />
      </button>
      <span className="w-12 text-center text-xs font-semibold text-royal-700 dark:text-royal-100">
        {fitWidth ? "Fit" : `${zoomPercentage}%`}
      </span>
      <button
        onClick={zoomIn}
        className="rounded-lg p-2 text-royal-600 hover:bg-royal-100 dark:text-royal-200 dark:hover:bg-white/10"
        aria-label="Zoom in"
        title="Zoom in"
      >
        <FiZoomIn size={16} />
      </button>
      <div className="mx-0.5 h-5 w-px bg-royal-200 dark:bg-white/10" />
      <button
        onClick={fitToWidth}
        className="rounded-lg p-2 text-royal-600 hover:bg-royal-100 dark:text-royal-200 dark:hover:bg-white/10"
        aria-label="Fit to width"
        title="Fit to width"
      >
        <FiMaximize2 size={16} />
      </button>
    </div>
  );
}
