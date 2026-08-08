"use client";

import { LayerFrame } from "@/components/pdfEditor/LayerFrame";
import type { HighlightLayer } from "@/types/editor";

interface HighlightLayerItemProps {
  layer: HighlightLayer;
  scale: number;
  isSelected: boolean;
}

export function HighlightLayerItem({
  layer,
  scale,
  isSelected,
}: HighlightLayerItemProps) {
  return (
    <LayerFrame layer={layer} scale={scale} isSelected={isSelected} resizable>
      <div
        className="h-full w-full rounded-sm mix-blend-multiply"
        style={{ backgroundColor: layer.color, opacity: 0.45 }}
      />
    </LayerFrame>
  );
}
