"use client";

import {
  ReactNode,
  useRef,
  useState,
  MouseEvent as ReactMouseEvent,
  RefObject,
} from "react";
import Draggable, {
  DraggableEvent,
  DraggableData,
} from "react-draggable";
import { FiTrash2, FiCopy } from "react-icons/fi";
import { useEditor } from "@/context/EditorContext";
import type { AnyLayer } from "@/types/editor";
import { cn } from "@/lib/utils/cn";

interface LayerFrameProps {
  layer: AnyLayer;
  scale: number;
  isSelected: boolean;
  children: ReactNode;

  /**
   * When true, the layer is in inline editing mode.
   * Dragging, resizing and action buttons are disabled.
   */
  isEditing?: boolean;

  resizable?: boolean;
  minWidth?: number;
  minHeight?: number;
  lockAspect?: boolean;
}

export function LayerFrame({
  layer,
  scale,
  isSelected,
  children,
  isEditing = false,
  resizable = false,
  minWidth = 20,
  minHeight = 20,
  lockAspect = false,
}: LayerFrameProps) {
  const {
    updateLayer,
    deleteLayer,
    duplicateLayer,
    setSelectedLayerId,
    activeTool,
  } = useEditor();

  const nodeRef = useRef<HTMLDivElement>(null);

  const [resizing, setResizing] = useState(false);

  const [dragPos, setDragPos] = useState({
    x: 0,
    y: 0,
  });

  const resizeStart = useRef<{
    mouseX: number;
    mouseY: number;
    width: number;
    height: number;
  } | null>(null);

  /**
   * Layer can be dragged only when:
   *
   * - select tool is active
   * - layer isn't locked
   * - layer isn't currently being edited
   * - layer isn't resizing
   */
  const interactive =
    activeTool === "select" &&
    !layer.locked &&
    !isEditing &&
    !resizing;

  const handleDrag = (
    _e: DraggableEvent,
    data: DraggableData
  ) => {
    if (isEditing) return;

    setDragPos({
      x: data.x,
      y: data.y,
    });
  };

  const handleDragStop = (
    _e: DraggableEvent,
    data: DraggableData
  ) => {
    if (isEditing) {
      setDragPos({
        x: 0,
        y: 0,
      });
      return;
    }

    updateLayer(layer.id, {
      x: layer.x + data.x / scale,
      y: layer.y + data.y / scale,
    });

    setDragPos({
      x: 0,
      y: 0,
    });
  };

  const handleResizeStart = (
    e: ReactMouseEvent<HTMLDivElement>
  ) => {
    /**
     * Never allow resize while editing text.
     */
    if (isEditing) return;

    e.stopPropagation();
    e.preventDefault();

    setResizing(true);

    resizeStart.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      width: layer.width,
      height: layer.height,
    };

    const onMove = (moveEvent: MouseEvent) => {
      if (!resizeStart.current) return;

      const dx =
        (moveEvent.clientX - resizeStart.current.mouseX) /
        scale;

      const dy =
        (moveEvent.clientY - resizeStart.current.mouseY) /
        scale;

      let newWidth = Math.max(
        minWidth,
        resizeStart.current.width + dx
      );

      let newHeight = Math.max(
        minHeight,
        resizeStart.current.height + dy
      );

      if (lockAspect) {
        const ratio =
          resizeStart.current.width /
          resizeStart.current.height;

        newHeight = newWidth / ratio;
      }

      updateLayer(
        layer.id,
        {
          width: newWidth,
          height: newHeight,
        },
        false
      );
    };

    const onUp = () => {
      setResizing(false);

      resizeStart.current = null;

      window.removeEventListener(
        "mousemove",
        onMove
      );

      window.removeEventListener(
        "mouseup",
        onUp
      );
    };

    window.addEventListener(
      "mousemove",
      onMove
    );

    window.addEventListener(
      "mouseup",
      onUp
    );
  };

  if (!layer.visible) {
    return null;
  }

  return (
    <Draggable
      nodeRef={
        nodeRef as RefObject<HTMLElement>
      }
      position={dragPos}
      onDrag={handleDrag}
      onStop={handleDragStop}
      disabled={!interactive}
      bounds="parent"
      cancel="textarea,input,button"
    >
      <div
        ref={nodeRef}
        onMouseDown={(e) => {
          /**
           * While editing, don't let the parent
           * steal the mouse event from textarea.
           */
          if (isEditing) {
            e.stopPropagation();
            return;
          }

          if (activeTool === "select") {
            e.stopPropagation();

            setSelectedLayerId(layer.id);
          } else if (
            activeTool === "eraser" &&
            (
              layer.type === "draw" ||
              layer.type === "highlight"
            )
          ) {
            e.stopPropagation();

            deleteLayer(layer.id);
          }
        }}
        onMouseEnter={(e) => {
          if (
            isEditing
          ) {
            return;
          }

          if (
            activeTool === "eraser" &&
            e.buttons === 1 &&
            (
              layer.type === "draw" ||
              layer.type === "highlight"
            )
          ) {
            deleteLayer(layer.id);
          }
        }}
        className={cn(
          "absolute group",

          /**
           * Editing mode:
           * Show normal text cursor instead of move cursor.
           */
          isEditing
            ? "cursor-text"
            : interactive
            ? "cursor-move"
            : activeTool === "eraser" &&
              (
                layer.type === "draw" ||
                layer.type === "highlight"
              )
            ? "cursor-cell"
            : "cursor-default"
        )}
        style={{
          left: layer.x * scale,
          top: layer.y * scale,
          width: layer.width * scale,
          height: layer.height * scale,
          opacity: layer.opacity,
          zIndex: 10 + layer.zIndex,
        }}
      >
        <div
          className={cn(
            "relative h-full w-full",

            /**
             * IMPORTANT:
             *
             * Don't show the selection outline while
             * editing the text.
             */
            isSelected &&
              interactive &&
              !isEditing &&
              "outline outline-2 outline-gold-500 outline-offset-2 rounded-sm"
          )}
          style={{
            transform: `rotate(${layer.rotation}deg)`,
            transformOrigin: "center center",
          }}
        >
          {children}

          {/**
           * Selection controls should disappear
           * completely during text editing.
           */}
          {isSelected &&
            interactive &&
            !isEditing && (
              <>
                <div className="absolute -top-9 right-0 flex items-center gap-1 rounded-lg bg-royal-900/90 px-1.5 py-1 shadow-lg">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();

                      duplicateLayer(layer.id);
                    }}
                    className="rounded p-1 text-white/80 hover:bg-white/10 hover:text-white"
                    aria-label="Duplicate layer"
                    title="Duplicate"
                  >
                    <FiCopy size={13} />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();

                      deleteLayer(layer.id);
                    }}
                    className="rounded p-1 text-white/80 hover:bg-red-500/80 hover:text-white"
                    aria-label="Delete layer"
                    title="Delete"
                  >
                    <FiTrash2 size={13} />
                  </button>
                </div>

                {resizable && (
                  <div
                    onMouseDown={handleResizeStart}
                    className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-se-resize rounded-full border-2 border-white bg-gold-500 shadow"
                  />
                )}
              </>
            )}
        </div>
      </div>
    </Draggable>
  );
}