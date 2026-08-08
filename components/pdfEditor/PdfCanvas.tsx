"use client";

import {
  useEffect,
  useRef,
  useState,
  useCallback,
  MouseEvent as ReactMouseEvent,
} from "react";
import { v4 as uuidv4 } from "uuid";

import { useEditor } from "@/context/EditorContext";
import { renderPageToDataUrl } from "@/lib/pdf/pdfRender";

import { TextLayerItem } from "@/components/pdfEditor/TextLayerItem";
import { ImageLayerItem } from "@/components/pdfEditor/ImageLayerItem";
import { HighlightLayerItem } from "@/components/pdfEditor/HighlightLayerItem";
import { DrawLayerItem } from "@/components/pdfEditor/DrawLayerItem";
import { DrawOverlay } from "@/components/pdfEditor/DrawOverlay";
import { Spinner } from "@/components/common/Spinner";

import type { HighlightLayer, TextLayer } from "@/types/editor";

export function PdfCanvas() {
  const {
    pdfDoc,
    docState,
    viewport,
    setZoom,
    activeTool,
    setActiveTool,
    addLayer,
    selectedLayerId,
    setSelectedLayerId,
  } = useEditor();

  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [pageDataUrl, setPageDataUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);

  const [highlightDraft, setHighlightDraft] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  const activePages = docState.pages.filter((p) => !p.deleted);

  const currentPageState =
    activePages[viewport.currentPage - 1];

  const pageIndex = currentPageState
    ? docState.pages.findIndex(
        (p) => p.id === currentPageState.id
      )
    : -1;

  /*
   * PDF render scale.
   *
   * The PDF image itself is rendered at a higher resolution,
   * while the editable layers use viewport.zoom.
   */
  const RENDER_SCALE_BASE = 1.6;

  const effectiveScale =
    viewport.zoom * RENDER_SCALE_BASE;

  /*
   * Render current PDF page.
   */
  const renderPage = useCallback(async () => {
    if (!pdfDoc || !currentPageState) {
      setPageDataUrl(null);
      return;
    }

    setRendering(true);

    try {
      const dataUrl = await renderPageToDataUrl(
        pdfDoc,
        currentPageState.originalIndex + 1,
        effectiveScale,
        0.92
      );

      setPageDataUrl(dataUrl);
    } catch (error) {
      console.error("Failed to render PDF page:", error);
      setPageDataUrl(null);
    } finally {
      setRendering(false);
    }
  }, [
    pdfDoc,
    currentPageState,
    effectiveScale,
  ]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  /*
   * Fit page to available width.
   */
  useEffect(() => {
    if (
      !viewport.fitWidth ||
      !containerRef.current ||
      !currentPageState
    ) {
      return;
    }

    const containerWidth =
      containerRef.current.clientWidth - 64;

    const isSideways =
      currentPageState.rotation % 180 !== 0;

    const baseWidth = isSideways
      ? currentPageState.height
      : currentPageState.width;

    const newZoom =
      containerWidth /
      baseWidth /
      RENDER_SCALE_BASE;

    const clamped = Math.min(
      4,
      Math.max(0.25, newZoom)
    );

    if (
      Math.abs(clamped - viewport.zoom) > 0.01
    ) {
      setZoom(clamped);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    viewport.fitWidth,
    currentPageState,
  ]);

  /*
   * All layers belonging to the current page.
   */
  const pageLayers = docState.layers
    .filter((layer) => layer.pageIndex === pageIndex)
    .sort((a, b) => a.zIndex - b.zIndex);

  /*
   * IMPORTANT:
   *
   * The PDF page is rendered as an image.
   * Therefore original PDF text is already inside
   * pageDataUrl.
   *
   * Original text layers are still rendered because
   * they are required for editing. TextLayerItem is
   * responsible for masking the original PDF text
   * while editing.
   */
  const textLayers = pageLayers.filter(
    (layer) => layer.type === "text"
  );

  const otherLayers = pageLayers.filter(
    (layer) => layer.type !== "text"
  );

  const displayWidth = currentPageState
    ? currentPageState.width * viewport.zoom
    : 0;

  const displayHeight = currentPageState
    ? currentPageState.height * viewport.zoom
    : 0;

  /*
   * Convert mouse position into PDF coordinates.
   */
  const getRelativePoint = (
    e: ReactMouseEvent
  ) => {
    const rect =
      wrapperRef.current?.getBoundingClientRect();

    if (!rect) {
      return {
        x: 0,
        y: 0,
      };
    }

    return {
      x:
        (e.clientX - rect.left) /
        viewport.zoom,

      y:
        (e.clientY - rect.top) /
        viewport.zoom,
    };
  };

  /*
   * Canvas click.
   *
   * Text tool:
   * click anywhere → create a new text layer.
   *
   * Select tool:
   * click empty area → deselect.
   */
  const handleCanvasClick = (
    e: ReactMouseEvent
  ) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }

    if (
      activeTool === "text" &&
      currentPageState
    ) {
      const point = getRelativePoint(e);

      const newLayer: TextLayer = {
        id: uuidv4(),
        type: "text",
        pageIndex,

        x: point.x,
        y: point.y,

        width: 220,
        height: 40,

        rotation: 0,
        opacity: 1,

        zIndex: docState.layers.length,

        locked: false,
        visible: true,

        text: "Double-click to edit",

        fontSize: 16,
        color: "#141650",

        fontWeight: "normal",
        fontStyle: "normal",

        fontFamily: "Helvetica",

        align: "left",
      };

      addLayer(newLayer);

      setActiveTool("select");

      return;
    }

    /*
     * Only deselect when clicking the actual canvas,
     * not a child layer.
     */
    if (e.target === wrapperRef.current) {
      setSelectedLayerId(null);
    }
  };

  /*
   * Highlight start.
   */
  const handleMouseDown = (
    e: ReactMouseEvent
  ) => {
    if (activeTool !== "highlight") {
      return;
    }

    const point = getRelativePoint(e);

    dragStartRef.current = point;

    setHighlightDraft({
      x: point.x,
      y: point.y,
      w: 0,
      h: 0,
    });
  };

  /*
   * Highlight drag.
   */
  const handleMouseMove = (
    e: ReactMouseEvent
  ) => {
    if (
      activeTool !== "highlight" ||
      !dragStartRef.current
    ) {
      return;
    }

    const point = getRelativePoint(e);

    const start = dragStartRef.current;

    setHighlightDraft({
      x: Math.min(
        start.x,
        point.x
      ),

      y: Math.min(
        start.y,
        point.y
      ),

      w: Math.abs(
        point.x - start.x
      ),

      h: Math.abs(
        point.y - start.y
      ),
    });
  };

  /*
   * Highlight finish.
   */
  const handleMouseUp = () => {
    if (
      activeTool !== "highlight" ||
      !highlightDraft
    ) {
      dragStartRef.current = null;
      return;
    }

    if (
      highlightDraft.w > 4 &&
      highlightDraft.h > 4
    ) {
      const newLayer: HighlightLayer = {
        id: uuidv4(),
        type: "highlight",
        pageIndex,

        x: highlightDraft.x,
        y: highlightDraft.y,

        width: highlightDraft.w,
        height: highlightDraft.h,

        rotation: 0,
        opacity: 1,

        zIndex: docState.layers.length,

        locked: false,
        visible: true,

        color: "#fbbf24",
      };

      addLayer(newLayer);

      setActiveTool("select");

      suppressNextClickRef.current = true;
    }

    dragStartRef.current = null;

    setHighlightDraft(null);
  };

  /*
   * No page.
   */
  if (!currentPageState) {
    return (
      <div className="flex h-full w-full items-center justify-center text-royal-400">
        No page selected
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-auto px-8 py-10"
    >
      <div
        style={{
          transform: `rotate(${currentPageState.rotation}deg)`,
          transition:
            "transform 0.3s ease",
        }}
        className="relative"
      >
        <div
          ref={wrapperRef}
          onClick={handleCanvasClick}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="relative select-none overflow-visible rounded-lg bg-white shadow-glass-lg ring-1 ring-royal-100 dark:ring-white/10"
          style={{
            width: displayWidth,
            height: displayHeight,

            cursor:
              activeTool === "text"
                ? "text"
                : activeTool === "highlight"
                ? "crosshair"
                : activeTool === "eraser"
                ? "cell"
                : "default",
          }}
        >
          {/*
           * PDF BACKGROUND
           *
           * This contains the original PDF page,
           * including the original text.
           */}
          {pageDataUrl && (
            <img
              src={pageDataUrl}
              alt={`Page ${viewport.currentPage}`}
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full select-none rounded-lg"
            />
          )}

          {/*
           * Loading indicator.
           */}
          {rendering && !pageDataUrl && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Spinner label="Rendering page..." />
            </div>
          )}

          {/*
           * NON-TEXT LAYERS FIRST
           *
           * Images, highlights and drawings.
           */}
          {otherLayers.map((layer) => {
            if (layer.type === "image") {
              return (
                <ImageLayerItem
                  key={layer.id}
                  layer={layer}
                  scale={viewport.zoom}
                  isSelected={
                    selectedLayerId === layer.id
                  }
                />
              );
            }

            if (layer.type === "highlight") {
              return (
                <HighlightLayerItem
                  key={layer.id}
                  layer={layer}
                  scale={viewport.zoom}
                  isSelected={
                    selectedLayerId === layer.id
                  }
                />
              );
            }

            if (layer.type === "draw") {
              return (
                <DrawLayerItem
                  key={layer.id}
                  layer={layer}
                  scale={viewport.zoom}
                  isSelected={
                    selectedLayerId === layer.id
                  }
                />
              );
            }

            return null;
          })}

          {/*
           * TEXT LAYERS LAST
           *
           * This is intentional.
           *
           * Text layers must stay above the PDF image
           * and above other editable layers so that
           * double-click editing works naturally.
           */}
          {textLayers.map((layer) => (
            <TextLayerItem
              key={layer.id}
              layer={layer as TextLayer}
              scale={viewport.zoom}
              isSelected={
                selectedLayerId === layer.id
              }
            />
          ))}

          {/*
           * Highlight drawing preview.
           */}
          {highlightDraft && (
            <div
              className="pointer-events-none absolute rounded-sm bg-gold-400/40 ring-1 ring-gold-500"
              style={{
                left:
                  highlightDraft.x *
                  viewport.zoom,

                top:
                  highlightDraft.y *
                  viewport.zoom,

                width:
                  highlightDraft.w *
                  viewport.zoom,

                height:
                  highlightDraft.h *
                  viewport.zoom,
              }}
            />
          )}

          {/*
           * Drawing overlay.
           */}
          {activeTool === "draw" && (
            <DrawOverlay
              pageIndex={pageIndex}
              scale={viewport.zoom}
              onStrokeComplete={() => {
                suppressNextClickRef.current = true;
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}