"use client";

import {
  useEffect,
  useRef,
  useState,
  MouseEvent as ReactMouseEvent,
  ChangeEvent,
  KeyboardEvent,
} from "react";

import { useEditor } from "@/context/EditorContext";
import type { TextLayer } from "@/types/editor";

interface TextLayerItemProps {
  layer: TextLayer;
  scale: number;
  isSelected: boolean;
}

export function TextLayerItem({
  layer,
  scale,
  isSelected,
}: TextLayerItemProps) {
  const {
    setSelectedLayerId,
    updateLayer,
    deleteLayer,
  } = useEditor();

  const [editing, setEditing] = useState(false);
  const [draftText, setDraftText] = useState(layer.text);

  const textareaRef =
    useRef<HTMLTextAreaElement>(null);

  /*
   * Keep local text synchronized with the layer.
   */
  useEffect(() => {
    if (!editing) {
      setDraftText(layer.text);
    }
  }, [layer.text, editing]);

  /*
   * Focus textarea when editing starts.
   */
  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();

      const length =
        textareaRef.current.value.length;

      textareaRef.current.setSelectionRange(
        length,
        length
      );
    }
  }, [editing]);

  /*
   * Start editing.
   */
  const startEditing = (
    e: ReactMouseEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (layer.locked) {
      return;
    }

    setSelectedLayerId(layer.id);
    setDraftText(layer.text);
    setEditing(true);
  };

  /*
   * Finish editing.
   */
  const finishEditing = () => {
    if (!editing) {
      return;
    }

    setEditing(false);

    const newText = draftText;

    if (newText !== layer.text) {
      updateLayer(layer.id, {
        text: newText,
      });
    }
  };

  /*
   * Text change.
   */
  const handleTextChange = (
    e: ChangeEvent<HTMLTextAreaElement>
  ) => {
    setDraftText(e.target.value);
  };

  /*
   * Keyboard shortcuts.
   *
   * Ctrl/Cmd + Enter = save
   * Escape = cancel
   */
  const handleKeyDown = (
    e: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      e.key === "Enter" &&
      (e.ctrlKey || e.metaKey)
    ) {
      e.preventDefault();
      finishEditing();
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();

      setDraftText(layer.text);
      setEditing(false);
    }
  };

  /*
   * Delete selected text layer.
   */
  const handleDelete = (
    e: ReactMouseEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (layer.locked) {
      return;
    }

    deleteLayer(layer.id);
  };

  /*
   * Selection.
   */
  const handleClick = (
    e: ReactMouseEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();

    setSelectedLayerId(layer.id);
  };

  /*
   * Double click = edit.
   */
  const handleDoubleClick = (
    e: ReactMouseEvent
  ) => {
    startEditing(e);
  };

  /*
   * Finish editing when clicking outside.
   */
  useEffect(() => {
    if (!editing) {
      return;
    }

    const handleOutsideClick = (
      e: MouseEvent
    ) => {
      const target =
        e.target as Node | null;

      if (
        textareaRef.current &&
        target &&
        !textareaRef.current.contains(target)
      ) {
        finishEditing();
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, [editing, draftText]);

  /*
   * Don't render invisible layers.
   */
  if (!layer.visible) {
    return null;
  }

  /*
   * Original PDF text:
   *
   * The original PDF is already rendered inside
   * PdfCanvas as an image.
   *
   * Therefore we MUST cover the original text
   * before drawing our editable text.
   *
   * This is the important part that prevents:
   *
   * ORIGINAL PDF TEXT
   * +
   * EDITOR TEXT
   *
   * from appearing as double text.
   */
  const isOriginal =
    Boolean(
      (layer as TextLayer & {
        isOriginal?: boolean;
      }).isOriginal
    );

  /*
   * Layer dimensions.
   */
  const width =
    Math.max(
      layer.width * scale,
      1
    );

  const height =
    Math.max(
      layer.height * scale,
      1
    );

  const left =
    layer.x * scale;

  const top =
    layer.y * scale;

  /*
   * Font size.
   */
  const fontSize =
    Math.max(
      layer.fontSize * scale,
      1
    );

  /*
   * Common text styles.
   */
  const textStyle: React.CSSProperties = {
    position: "absolute",

    left: 0,
    top: 0,

    width: "100%",
    height: "100%",

    boxSizing: "border-box",

    fontFamily:
      layer.fontFamily ||
      "Helvetica, Arial, sans-serif",

    fontSize,

    fontWeight:
      layer.fontWeight || "normal",

    fontStyle:
      layer.fontStyle || "normal",

    color:
      layer.color || "#141650",

    textAlign:
      layer.align || "left",

    lineHeight: 1.15,

    whiteSpace: "pre-wrap",

    overflow: "hidden",

    wordBreak: "break-word",

    margin: 0,

    padding: 0,

    border: "none",

    outline: "none",

    background: "transparent",

    opacity:
      layer.opacity ?? 1,

    transformOrigin:
      "top left",

    pointerEvents:
      editing ? "auto" : "none",
  };

  /*
   * Main wrapper.
   */
  return (
    <div
      className="absolute"
      style={{
        left,
        top,

        width,
        height,

        zIndex:
          isSelected
            ? 9999
            : layer.zIndex,

        transform: `rotate(${layer.rotation || 0}deg)`,

        transformOrigin:
          "top left",

        opacity:
          layer.opacity ?? 1,

        pointerEvents:
          layer.locked
            ? "none"
            : "auto",
      }}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleDelete}
    >
      {/*
       * ==========================================================
       * ORIGINAL PDF TEXT MASK
       * ==========================================================
       *
       * The PDF image already contains the original text.
       *
       * Without this white layer:
       *
       * PDF text
       *    +
       * editable text
       *
       * = DOUBLE TEXT
       *
       * So original text layers always receive a white mask.
       */}
      {isOriginal && (
        <div
          className="absolute"
          style={{
            left: -1,
            top: -1,

            width:
              "calc(100% + 2px)",

            height:
              "calc(100% + 2px)",

            backgroundColor:
              "#ffffff",

            pointerEvents:
              "none",

            zIndex: 0,
          }}
        />
      )}

      {/*
       * ==========================================================
       * EDITING MODE
       * ==========================================================
       */}
      {editing ? (
        <textarea
          ref={textareaRef}
          value={draftText}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          onClick={(e) =>
            e.stopPropagation()
          }
          onDoubleClick={(e) =>
            e.stopPropagation()
          }
          spellCheck={false}
          style={{
            ...textStyle,

            zIndex: 2,

            resize: "none",

            cursor: "text",

            background:
              "rgba(255,255,255,0.96)",

            border:
              isSelected
                ? "1px solid rgba(37,99,235,0.65)"
                : "1px solid transparent",

            borderRadius: 2,

            padding:
              "1px 2px",

            pointerEvents:
              "auto",
          }}
        />
      ) : (
        /*
         * ========================================================
         * NORMAL TEXT MODE
         * ========================================================
         */
        <div
          style={{
            ...textStyle,

            zIndex: 1,

            cursor:
              layer.locked
                ? "default"
                : "text",

            pointerEvents:
              "auto",

            userSelect:
              "none",

            background:
              "transparent",

            padding:
              "1px 2px",
          }}
        >
          {layer.text}
        </div>
      )}

      {/*
       * ==========================================================
       * SELECTION BORDER
       * ==========================================================
       */}
      {isSelected &&
        !editing &&
        !layer.locked && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: -2,
              top: -2,

              width:
                "calc(100% + 4px)",

              height:
                "calc(100% + 4px)",

              border:
                "1px solid rgba(37,99,235,0.75)",

              borderRadius: 2,

              zIndex: 10,
            }}
          />
        )}

      {/*
       * ==========================================================
       * EDITING HINT
       * ==========================================================
       */}
      {editing && (
        <div
          className="pointer-events-none absolute"
          style={{
            left: 0,
            top:
              height + 4,

            fontSize: 9,

            lineHeight: "12px",

            whiteSpace: "nowrap",

            padding:
              "1px 4px",

            borderRadius: 3,

            background:
              "rgba(37,99,235,0.9)",

            color: "#ffffff",

            zIndex: 20,
          }}
        >
          Ctrl + Enter to save
        </div>
      )}
    </div>
  );
}