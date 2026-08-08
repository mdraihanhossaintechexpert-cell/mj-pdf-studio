"use client";

import { useCallback } from "react";
import { useEditor } from "@/context/EditorContext";

const ZOOM_STEP = 0.15;
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;

export function useZoom() {
  const { viewport, setZoom, setFitWidth } = useEditor();

  const zoomIn = useCallback(() => {
    setZoom(Math.min(MAX_ZOOM, viewport.zoom + ZOOM_STEP));
  }, [viewport.zoom, setZoom]);

  const zoomOut = useCallback(() => {
    setZoom(Math.max(MIN_ZOOM, viewport.zoom - ZOOM_STEP));
  }, [viewport.zoom, setZoom]);

  const zoomReset = useCallback(() => {
    setZoom(1);
  }, [setZoom]);

  const fitToWidth = useCallback(() => {
    setFitWidth(true);
  }, [setFitWidth]);

  return {
    zoom: viewport.zoom,
    fitWidth: viewport.fitWidth,
    zoomIn,
    zoomOut,
    zoomReset,
    fitToWidth,
    zoomPercentage: Math.round(viewport.zoom * 100),
  };
}
