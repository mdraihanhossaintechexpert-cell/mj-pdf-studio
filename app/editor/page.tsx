"use client";

import { useEffect } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiFileText,
} from "react-icons/fi";

import { useEditor } from "@/context/EditorContext";
import { useToast } from "@/context/ToastContext";

import { Dropzone } from "@/components/common/Dropzone";
import { Button } from "@/components/common/Button";
import { Spinner } from "@/components/common/Spinner";
import { BackButton } from "@/components/common/BackButton";

import Toolbar from "@/components/pdfEditor/Toolbar";
import { EditorSidebar } from "@/components/pdfEditor/EditorSidebar";
import { PdfCanvas } from "@/components/pdfEditor/PdfCanvas";

import { isPdfFile } from "@/lib/utils/fileUtils";
import { consumePendingFile } from "@/lib/utils/pendingFile";

export default function EditorPage() {
  const {
    isLoaded,
    isLoading,
    loadError,
    loadFile,
    docState,
    viewport,
    setCurrentPage,
    hasSavedProject,
    loadSavedProject,
  } = useEditor();

  const { showToast } = useToast();

  /*
   * Show editor loading errors
   */
  useEffect(() => {
    if (loadError) {
      showToast(loadError, "error");
    }
  }, [loadError, showToast]);

  /*
   * Load PDF that was selected from the Dashboard.
   */
  useEffect(() => {
    const pendingFile = consumePendingFile();

    if (pendingFile) {
      loadFile(pendingFile);
    }
  }, [loadFile]);

  /*
   * Handle PDF upload directly from the editor page.
   */
  const handleFiles = (files: File[]) => {
    const file = files?.[0];

    if (!file) {
      return;
    }

    if (!isPdfFile(file)) {
      showToast("Please upload a valid PDF file.", "error");
      return;
    }

    loadFile(file);
  };

  /*
   * Active pages only.
   */
  const activePages = docState.pages.filter(
    (page) => !page.deleted
  );

  const totalPages = activePages.length;

  /*
   * Previous page.
   */
  const handlePreviousPage = () => {
    setCurrentPage(
      Math.max(1, viewport.currentPage - 1)
    );
  };

  /*
   * Next page.
   */
  const handleNextPage = () => {
    setCurrentPage(
      Math.min(
        totalPages,
        viewport.currentPage + 1
      )
    );
  };

  /*
   * Empty editor / upload screen.
   */
  if (!isLoaded) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-16">
        <div className="w-full max-w-xl">

          <BackButton className="mb-6" />

          <div className="mb-8 text-center">
            <h1 className="font-display text-2xl font-bold text-royal-900 dark:text-white sm:text-3xl">
              Open a PDF to start editing
            </h1>

            <p className="mt-2 text-sm text-royal-500 dark:text-royal-300">
              Upload any PDF to add text, images, highlights,
              drawings, and rearrange pages — all directly
              in your browser.
            </p>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-16">
              <Spinner
                size={36}
                label="Loading your document..."
              />
            </div>
          ) : (
            <>
              <Dropzone
                onFilesAccepted={handleFiles}
                accept={{
                  "application/pdf": [".pdf"],
                }}
                icon={<FiFileText size={28} />}
                title="Drag & drop your PDF here"
                subtitle="or click to browse from your device"
              />

              {hasSavedProject() && (
                <div className="mt-4 flex justify-center">
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      const restored =
                        await loadSavedProject();

                      showToast(
                        restored
                          ? "Restored your saved project"
                          : "Could not restore saved project",
                        restored
                          ? "success"
                          : "error"
                      );
                    }}
                  >
                    Restore last saved project
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  /*
   * Main PDF Editor.
   */
  return (
    <div className="flex h-[calc(100vh-64px)] min-h-0 flex-col overflow-hidden">

      {/* Top editor toolbar */}
      <Toolbar />

      <div className="flex min-h-0 flex-1 overflow-hidden">

        {/* Left editor sidebar */}
        <EditorSidebar />

        {/* Main PDF workspace */}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">

          {/* PDF Canvas */}
          <div className="min-h-0 flex-1 overflow-hidden">
            <PdfCanvas />
          </div>

          {/* Page navigation */}
          <div className="flex shrink-0 items-center justify-center gap-4 border-t border-royal-100 bg-white/70 py-2.5 backdrop-blur-xl dark:border-white/10 dark:bg-royal-950/60">

            <button
              type="button"
              onClick={handlePreviousPage}
              disabled={
                viewport.currentPage <= 1
              }
              className="rounded-lg p-2 text-royal-600 transition-colors hover:bg-royal-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-royal-200 dark:hover:bg-white/10"
              aria-label="Previous page"
              title="Previous page"
            >
              <FiChevronLeft size={18} />
            </button>

            <span className="min-w-[110px] text-center text-sm font-medium text-royal-700 dark:text-royal-100">
              Page {viewport.currentPage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={handleNextPage}
              disabled={
                viewport.currentPage >= totalPages
              }
              className="rounded-lg p-2 text-royal-600 transition-colors hover:bg-royal-100 disabled:cursor-not-allowed disabled:opacity-30 dark:text-royal-200 dark:hover:bg-white/10"
              aria-label="Next page"
              title="Next page"
            >
              <FiChevronRight size={18} />
            </button>

          </div>
        </main>
      </div>
    </div>
  );
}