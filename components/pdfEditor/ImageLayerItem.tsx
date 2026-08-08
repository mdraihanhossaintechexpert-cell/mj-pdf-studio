"use client";

import { LayerFrame } from "@/components/pdfEditor/LayerFrame";
import type { ImageLayer } from "@/types/editor";

interface ImageLayerItemProps {
  layer: ImageLayer;
  scale: number;
  isSelected: boolean;
}

export function ImageLayerItem({ layer, scale, isSelected }: ImageLayerItemProps) {
  return (
    <LayerFrame
      layer={layer}
      scale={scale}
      isSelected={isSelected}
      resizable
      lockAspect
      minWidth={30}
      minHeight={30}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={layer.src}
        alt="Inserted"
        draggable={false}
        className="h-full w-full select-none object-contain"
      />
    </LayerFrame>
  );
}
