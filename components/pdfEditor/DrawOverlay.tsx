"use client";

import { useRef, useState, MouseEvent as ReactMouseEvent } from "react";
import { v4 as uuidv4 } from "uuid";
import { useEditor } from "@/context/EditorContext";
import type { DrawLayer } from "@/types/editor";

interface DrawOverlayProps {
  pageIndex: number;
  scale: number;
  onStrokeComplete?: () => void;
}

export function DrawOverlay({ pageIndex, scale, onStrokeComplete }: DrawOverlayProps) {
  const { addLayer, docState, setActiveTool } = useEditor();
  const overlayRef = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);

  const getPoint = (e: ReactMouseEvent) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (e.clientX - rect.left) / scale,
      y: (e.clientY - rect.top) / scale,
    };
  };

  const handleMouseDown = (e: ReactMouseEvent) => {
    setIsDrawing(true);
    setPoints([getPoint(e)]);
  };

  const handleMouseMove = (e: ReactMouseEvent) => {
    if (!isDrawing) return;
    setPoints((prev) => [...prev, getPoint(e)]);
  };

  const handleMouseUp = () => {
    if (!isDrawing || points.length < 2) {
      setIsDrawing(false);
      setPoints([]);
      return;
    }
    const minX = Math.min(...points.map((p) => p.x));
    const minY = Math.min(...points.map((p) => p.y));
    const maxX = Math.max(...points.map((p) => p.x));
    const maxY = Math.max(...points.map((p) => p.y));
    const padding = 4;

    const normalized = points.map((p) => ({
      x: p.x - minX + padding,
      y: p.y - minY + padding,
    }));

    const newLayer: DrawLayer = {
      id: uuidv4(),
      type: "draw",
      pageIndex,
      x: minX - padding,
      y: minY - padding,
      width: maxX - minX + padding * 2,
      height: maxY - minY + padding * 2,
      rotation: 0,
      opacity: 1,
      zIndex: docState.layers.length,
      locked: false,
      visible: true,
      points: normalized,
      color: "#3b3fd4",
      strokeWidth: 2.5,
    };
    addLayer(newLayer);
    setIsDrawing(false);
    setPoints([]);
    setActiveTool("select");
    onStrokeComplete?.();
  };

  const pointsAttr = points.map((p) => `${p.x * scale},${p.y * scale}`).join(" ");

  return (
    <div
      ref={overlayRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className="absolute inset-0 z-50 cursor-crosshair"
    >
      {points.length > 1 && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
          <polyline
            points={pointsAttr}
            fill="none"
            stroke="#3b3fd4"
            strokeWidth={2.5 * scale}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
}
