"use client";

import { useEffect, useState, useRef } from "react";
import { FiRotateCw, FiTrash2, FiRotateCcw as FiRestore } from "react-icons/fi";
import { useEditor } from "@/context/EditorContext";
import { renderPageToDataUrl } from "@/lib/pdf/pdfRender";
import { cn } from "@/lib/utils/cn";
import { Spinner } from "@/components/common/Spinner";

export function PageThumbnails() {
  const { pdfDoc, docState, viewport, setCurrentPage, rotatePage, deletePage, restorePage, reorderPages } =
    useEditor();
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;

    async function generate() {
      setLoadingThumbs(true);
      const next: Record<string, string> = {};
      for (const page of docState.pages) {
        if (cancelled) return;
        try {
          const dataUrl = await renderPageToDataUrl(
            pdfDoc!,
            page.originalIndex + 1,
            0.28,
            0.7
          );
          next[page.id] = dataUrl;
          if (!cancelled) setThumbnails((prev) => ({ ...prev, [page.id]: dataUrl }));
        } catch {
          // skip failed thumbnail
        }
      }
      if (!cancelled) setLoadingThumbs(false);
    }

    generate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfDoc, docState.pages.length]);

  const activePages = docState.pages.filter((p) => !p.deleted);
  const deletedPages = docState.pages.filter((p) => p.deleted);

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3">
      {loadingThumbs && Object.keys(thumbnails).length === 0 && (
        <div className="py-8">
          <Spinner label="Generating thumbnails..." />
        </div>
      )}

      {activePages.map((page, index) => {
        const docIndex = docState.pages.findIndex((p) => p.id === page.id);
        const isActive = index === viewport.currentPage - 1;

        return (
          <div
            key={page.id}
            draggable
            onDragStart={() => (dragIndexRef.current = docIndex)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverIndex(docIndex);
            }}
            onDragLeave={() => setDragOverIndex(null)}
            onDrop={(e) => {
              e.preventDefault();
              const from = dragIndexRef.current;
              setDragOverIndex(null);
              if (from === null || from === docIndex) return;
              reorderPages(from, docIndex);
              dragIndexRef.current = null;
            }}
            onClick={() => setCurrentPage(index + 1)}
            className={cn(
              "group relative cursor-pointer rounded-2xl border-2 p-2 transition-all",
              isActive
                ? "border-royal-500 bg-royal-50 dark:bg-white/5 shadow-royal-glow"
                : "border-transparent hover:border-royal-200 dark:hover:border-white/10",
              dragOverIndex === docIndex && "border-gold-400"
            )}
          >
            <div
              className="relative mx-auto overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-royal-100 dark:ring-white/10"
              style={{
                transform: `rotate(${page.rotation}deg)`,
                transition: "transform 0.3s ease",
              }}
            >
              {thumbnails[page.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thumbnails[page.id]}
                  alt={`Page ${index + 1} thumbnail`}
                  className="w-full"
                  draggable={false}
                />
              ) : (
                <div className="aspect-[3/4] w-full animate-pulse bg-royal-100 dark:bg-white/10" />
              )}
            </div>

            <p className="mt-1.5 text-center text-[11px] font-semibold text-royal-500 dark:text-royal-300">
              Page {index + 1}
            </p>

            <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  rotatePage(page.id, 90);
                }}
                className="rounded-md bg-royal-900/80 p-1 text-white hover:bg-royal-700"
                title="Rotate page"
                aria-label="Rotate page"
              >
                <FiRotateCw size={11} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deletePage(page.id);
                }}
                className="rounded-md bg-red-500/90 p-1 text-white hover:bg-red-600"
                title="Delete page"
                aria-label="Delete page"
              >
                <FiTrash2 size={11} />
              </button>
            </div>
          </div>
        );
      })}

      {deletedPages.length > 0 && (
        <div className="mt-2 border-t border-dashed border-royal-200 dark:border-white/10 pt-3">
          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-royal-400">
            Removed pages
          </p>
          {deletedPages.map((page) => (
            <div
              key={page.id}
              className="mb-2 flex items-center justify-between rounded-xl bg-royal-50 dark:bg-white/5 px-3 py-2 text-xs text-royal-500 dark:text-royal-300"
            >
              <span>Page (removed)</span>
              <button
                onClick={() => restorePage(page.id)}
                className="flex items-center gap-1 rounded-md bg-royal-100 dark:bg-white/10 px-2 py-1 font-medium text-royal-600 dark:text-royal-100 hover:bg-royal-200"
              >
                <FiRestore size={11} /> Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
