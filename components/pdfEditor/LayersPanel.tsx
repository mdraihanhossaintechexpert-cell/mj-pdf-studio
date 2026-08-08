"use client";

import { FiEye, FiEyeOff, FiLock, FiUnlock, FiTrash2, FiType, FiImage, FiEdit3, FiPenTool, FiChevronUp, FiChevronDown } from "react-icons/fi";
import { useEditor } from "@/context/EditorContext";
import { cn } from "@/lib/utils/cn";
import type { AnyLayer } from "@/types/editor";

const LAYER_ICONS: Record<AnyLayer["type"], React.ReactNode> = {
  text: <FiType size={13} />,
  image: <FiImage size={13} />,
  highlight: <FiEdit3 size={13} />,
  draw: <FiPenTool size={13} />,
};

function layerLabel(layer: AnyLayer): string {
  if (layer.type === "text") return layer.text.slice(0, 22) || "Text layer";
  if (layer.type === "image") return "Image";
  if (layer.type === "highlight") return "Highlight";
  return "Drawing";
}

export function LayersPanel() {
  const {
    docState,
    viewport,
    selectedLayerId,
    setSelectedLayerId,
    updateLayer,
    deleteLayer,
  } = useEditor();

  const activePages = docState.pages.filter((p) => !p.deleted);
  const currentPageState = activePages[viewport.currentPage - 1];
  const pageIndex = currentPageState
    ? docState.pages.findIndex((p) => p.id === currentPageState.id)
    : -1;

  const pageLayers = docState.layers
    .filter((l) => l.pageIndex === pageIndex)
    .sort((a, b) => b.zIndex - a.zIndex);

  const moveZ = (layer: AnyLayer, direction: "up" | "down") => {
    const maxZ = Math.max(...docState.layers.map((l) => l.zIndex), 0);
    const minZ = Math.min(...docState.layers.map((l) => l.zIndex), 0);
    const delta = direction === "up" ? 1 : -1;
    const target = layer.zIndex + delta;
    updateLayer(layer.id, {
      zIndex: Math.min(maxZ + 1, Math.max(minZ - 1, target)),
    });
  };

  if (pageLayers.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <FiEdit3 className="text-royal-300 dark:text-royal-600" size={28} />
        <p className="text-sm text-royal-400 dark:text-royal-400">
          No layers on this page yet. Use the toolbar to add text, images,
          highlights, or drawings.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-1.5 overflow-y-auto p-3">
      {pageLayers.map((layer) => {
        const isSelected = selectedLayerId === layer.id;
        return (
          <div
            key={layer.id}
            onClick={() => setSelectedLayerId(layer.id)}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 transition-colors",
              isSelected
                ? "border-royal-400 bg-royal-50 dark:bg-white/5"
                : "border-transparent hover:bg-royal-50/60 dark:hover:bg-white/5"
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-royal-100 text-royal-600 dark:bg-white/10 dark:text-royal-200">
              {LAYER_ICONS[layer.type]}
            </span>
            <span className="flex-1 truncate text-xs font-medium text-royal-700 dark:text-royal-100">
              {layerLabel(layer)}
            </span>

            <button
              onClick={(e) => {
                e.stopPropagation();
                moveZ(layer, "up");
              }}
              className="rounded p-1 text-royal-400 hover:bg-royal-100 dark:hover:bg-white/10"
              title="Bring forward"
            >
              <FiChevronUp size={13} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                moveZ(layer, "down");
              }}
              className="rounded p-1 text-royal-400 hover:bg-royal-100 dark:hover:bg-white/10"
              title="Send backward"
            >
              <FiChevronDown size={13} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateLayer(layer.id, { visible: !layer.visible });
              }}
              className="rounded p-1 text-royal-400 hover:bg-royal-100 dark:hover:bg-white/10"
              title={layer.visible ? "Hide layer" : "Show layer"}
            >
              {layer.visible ? <FiEye size={13} /> : <FiEyeOff size={13} />}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                updateLayer(layer.id, { locked: !layer.locked });
              }}
              className="rounded p-1 text-royal-400 hover:bg-royal-100 dark:hover:bg-white/10"
              title={layer.locked ? "Unlock layer" : "Lock layer"}
            >
              {layer.locked ? <FiLock size={13} /> : <FiUnlock size={13} />}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                deleteLayer(layer.id);
              }}
              className="rounded p-1 text-royal-400 hover:bg-red-100 hover:text-red-500 dark:hover:bg-red-500/20"
              title="Delete layer"
            >
              <FiTrash2 size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
