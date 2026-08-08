"use client";

import { useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import {
  FiFolder,
  FiSave,
  FiDownload,
  FiCornerUpLeft,
  FiCornerUpRight,
  FiType,
  FiImage,
  FiEdit3,
  FiPenTool,
  FiRotateCw,
  FiTrash2,
  FiMousePointer,
  FiArrowLeft,
} from "react-icons/fi";
import { TbEraser } from "react-icons/tb";

import { useEditor } from "@/context/EditorContext";
import { useToast } from "@/context/ToastContext";
import { useSmartBack } from "@/hooks/useSmartBack";
import { ZoomControls } from "@/components/pdfEditor/ZoomControls";
import { downloadUint8Array } from "@/lib/utils/downloadFile";
import {
  readFileAsDataURL,
  stripExtension,
  isPdfFile,
  isImageFile,
} from "@/lib/utils/fileUtils";

import type { ImageLayer, ToolType } from "@/types/editor";
import { cn } from "@/lib/utils/cn";

interface ToolButtonConfig {
  tool: ToolType;
  icon: React.ReactNode;
  label: string;
}

export function Toolbar() {
  const {
    docState,
    isLoaded,
    activeTool,
    setActiveTool,
    canUndo,
    canRedo,
    undo,
    redo,
    loadFile,
    addLayer,
    viewport,
    rotatePage,
    deletePage,
    exportPdf,
    saveProject,
  } = useEditor();

  const { showToast } = useToast();
  const goBack = useSmartBack("/");

  const openInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [isExporting, setIsExporting] = useState(false);

  /*
   * Active page
   */
  const activePages = docState.pages.filter((p) => !p.deleted);

  const currentPageState =
    activePages[viewport.currentPage - 1] ?? null;

  const currentPageDocIndex = currentPageState
    ? docState.pages.findIndex(
        (p) => p.id === currentPageState.id
      )
    : -1;

  /*
   * Editor tools
   */
  const tools: ToolButtonConfig[] = [
    {
      tool: "select",
      icon: <FiMousePointer size={17} />,
      label: "Select",
    },
    {
      tool: "text",
      icon: <FiType size={17} />,
      label: "Add Text",
    },
    {
      tool: "highlight",
      icon: <FiEdit3 size={17} />,
      label: "Highlight",
    },
    {
      tool: "draw",
      icon: <FiPenTool size={17} />,
      label: "Draw",
    },
    {
      tool: "eraser",
      icon: <TbEraser size={17} />,
      label: "Eraser",
    },
  ];

  /*
   * Open PDF
   */
  const handleOpenFile = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!isPdfFile(file)) {
      showToast(
        "Please select a valid PDF file.",
        "error"
      );

      e.target.value = "";
      return;
    }

    loadFile(file)
      .then(() => {
        showToast(
          `Opened ${file.name}`,
          "success"
        );
      })
      .catch((error) => {
        showToast(
          error instanceof Error
            ? error.message
            : "Failed to open PDF.",
          "error"
        );
      });

    e.target.value = "";
  };

  /*
   * Add image
   */
  const handleAddImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file || !currentPageState) {
      return;
    }

    if (!isImageFile(file)) {
      showToast(
        "Please select a valid image file.",
        "error"
      );
      return;
    }

    try {
      const dataUrl = await readFileAsDataURL(file);

      const img = new window.Image();

      img.onload = () => {
        const maxWidth =
          currentPageState.width * 0.5;

        const scaleFactor = Math.min(
          1,
          maxWidth / img.naturalWidth
        );

        const width =
          img.naturalWidth * scaleFactor;

        const height =
          img.naturalHeight * scaleFactor;

        const layer: ImageLayer = {
          id: uuidv4(),
          type: "image",
          pageIndex: currentPageDocIndex,

          x:
            (currentPageState.width - width) / 2,

          y:
            (currentPageState.height - height) / 2,

          width,
          height,

          rotation: 0,
          opacity: 1,

          zIndex: docState.layers.length,

          locked: false,
          visible: true,

          src: dataUrl,

          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
        };

        addLayer(layer);

        setActiveTool("select");

        showToast(
          "Image added successfully",
          "success"
        );
      };

      img.onerror = () => {
        showToast(
          "Could not load the selected image.",
          "error"
        );
      };

      img.src = dataUrl;
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Failed to add image.",
        "error"
      );
    }
  };

  /*
   * Rotate page
   */
  const handleRotate = () => {
    if (!currentPageState) {
      return;
    }

    rotatePage(
      currentPageState.id,
      90
    );
  };

  /*
   * Delete page
   */
  const handleDeletePage = () => {
    if (!currentPageState) {
      return;
    }

    if (activePages.length <= 1) {
      showToast(
        "A document needs at least one page.",
        "error"
      );
      return;
    }

    deletePage(currentPageState.id);

    showToast(
      "Page deleted",
      "success"
    );
  };

  /*
   * Export PDF
   */
  const handleExport = async (
    download: boolean
  ) => {
    if (!isLoaded || isExporting) {
      return;
    }

    setIsExporting(true);

    try {
      const bytes = await exportPdf();

      if (download) {
        downloadUint8Array(
          bytes,
          `${
            stripExtension(
              docState.fileName
            ) || "document"
          }-edited.pdf`
        );

        showToast(
          "PDF downloaded successfully",
          "success"
        );
      } else {
        showToast(
          "PDF exported successfully",
          "success"
        );
      }
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Failed to export PDF.",
        "error"
      );
    } finally {
      setIsExporting(false);
    }
  };

  /*
   * Save project
   */
  const handleSave = async () => {
    if (!isLoaded) {
      return;
    }

    try {
      const success = await saveProject();

      showToast(
        success
          ? "Project saved to this browser"
          : "Could not save project (file may be too large)",
        success
          ? "success"
          : "error"
      );
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Failed to save project.",
        "error"
      );
    }
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        "border-b border-royal-100",
        "dark:border-white/10",
        "bg-white/70 dark:bg-royal-950/60",
        "backdrop-blur-xl",
        "px-4 py-2.5"
      )}
    >
      {/* Hidden PDF input */}
      <input
        ref={openInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={handleOpenFile}
      />

      {/* Hidden image input */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAddImage}
      />

      {/* Back */}
      <ToolbarButton
        icon={
          <FiArrowLeft size={17} />
        }
        label="Back"
        onClick={goBack}
      />

      <ToolbarDivider />

      {/* Open */}
      <ToolbarButton
        icon={
          <FiFolder size={17} />
        }
        label="Open"
        onClick={() =>
          openInputRef.current?.click()
        }
      />

      <ToolbarDivider />

      {/* Save */}
      <ToolbarButton
        icon={
          <FiSave size={17} />
        }
        label="Save"
        onClick={handleSave}
        disabled={!isLoaded}
      />

      {/* Export */}
      <ToolbarButton
        icon={
          <FiDownload size={17} />
        }
        label="Export"
        onClick={() =>
          handleExport(false)
        }
        disabled={
          !isLoaded || isExporting
        }
      />

      {/* Download */}
      <ToolbarButton
        icon={
          <FiDownload size={17} />
        }
        label="Download"
        onClick={() =>
          handleExport(true)
        }
        disabled={
          !isLoaded || isExporting
        }
        primary
      />

      <ToolbarDivider />

      {/* Undo */}
      <ToolbarButton
        icon={
          <FiCornerUpLeft size={17} />
        }
        label="Undo"
        onClick={undo}
        disabled={!canUndo}
      />

      {/* Redo */}
      <ToolbarButton
        icon={
          <FiCornerUpRight size={17} />
        }
        label="Redo"
        onClick={redo}
        disabled={!canRedo}
      />

      <ToolbarDivider />

      {/* Editor tools */}
      {tools.map((tool) => (
        <ToolbarButton
          key={tool.tool}
          icon={tool.icon}
          label={tool.label}
          onClick={() =>
            setActiveTool(tool.tool)
          }
          active={
            activeTool === tool.tool
          }
          disabled={!isLoaded}
        />
      ))}

      {/* Add image */}
      <ToolbarButton
        icon={
          <FiImage size={17} />
        }
        label="Add Image"
        onClick={() =>
          imageInputRef.current?.click()
        }
        disabled={!isLoaded}
      />

      <ToolbarDivider />

      {/* Rotate */}
      <ToolbarButton
        icon={
          <FiRotateCw size={17} />
        }
        label="Rotate"
        onClick={handleRotate}
        disabled={!isLoaded}
      />

      {/* Delete page */}
      <ToolbarButton
        icon={
          <FiTrash2 size={17} />
        }
        label="Delete Page"
        onClick={handleDeletePage}
        disabled={!isLoaded}
      />

      {/* Zoom */}
      <div className="ml-auto flex items-center gap-2">
        <ZoomControls />
      </div>
    </div>
  );
}

/*
 * Divider
 */
function ToolbarDivider() {
  return (
    <div
      className={cn(
        "mx-1 h-6 w-px",
        "bg-royal-200",
        "dark:bg-white/10"
      )}
    />
  );
}

/*
 * Toolbar Button
 */
function ToolbarButton({
  icon,
  label,
  onClick,
  active = false,
  disabled = false,
  primary = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "flex items-center gap-1.5",
        "rounded-xl px-2.5 py-2",
        "text-xs font-medium",
        "transition-colors",
        "disabled:cursor-not-allowed",
        "disabled:opacity-40",

        active
          ? "bg-royal-gradient text-white shadow-royal-glow"
          : primary
          ? "bg-gold-gradient text-royal-950 shadow-gold hover:brightness-105"
          : "text-royal-600 hover:bg-royal-100 dark:text-royal-200 dark:hover:bg-white/10"
      )}
    >
      {icon}

      <span className="hidden lg:inline">
        {label}
      </span>
    </button>
  );
}

/*
 * IMPORTANT:
 * Default export + named export.
 *
 * So BOTH of these imports work:
 *
 * import Toolbar from "./Toolbar";
 *
 * AND
 *
 * import { Toolbar } from "./Toolbar";
 */
export default Toolbar;