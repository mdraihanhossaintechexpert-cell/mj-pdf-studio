"use client";

import { LayerFrame } from "@/components/pdfEditor/LayerFrame";
import type { DrawLayer } from "@/types/editor";

interface DrawLayerItemProps {
  layer: DrawLayer;
  scale: number;
  isSelected: boolean;
}

export function DrawLayerItem({ layer, scale, isSelected }: DrawLayerItemProps) {
  const pointsAttr = layer.points
    .map((p) => `${p.x * scale},${p.y * scale}`)
    .join(" ");

  return (
    <LayerFrame layer={layer} scale={scale} isSelected={isSelected}>
      <svg
        width={layer.width * scale}
        height={layer.height * scale}
        className="pointer-events-none absolute left-0 top-0 overflow-visible"
      >
        <polyline
          points={pointsAttr}
          fill="none"
          stroke={layer.color}
          strokeWidth={layer.strokeWidth * scale}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </LayerFrame>
  );
}
