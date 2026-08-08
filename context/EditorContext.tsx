"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  ReactNode,
} from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { v4 as uuidv4 } from "uuid";
import { useHistory } from "@/hooks/useHistory";
import {
  AnyLayer,
  EditorDocumentState,
  LayerUpdate,
  PageState,
  SidebarTab,
  ToolType,
  ViewportState,
} from "@/types/editor";
import { loadPdfDocument, getPageDimensions, extractPageText } from "@/lib/pdf/pdfRender";
import { buildExportedPdf } from "@/lib/pdf/pdfEngine";
import { readFileAsArrayBuffer } from "@/lib/utils/fileUtils";

const EMPTY_STATE: EditorDocumentState = {
  fileName: "",
  pages: [],
  layers: [],
};

const SAVE_KEY = "mj-pdf-studio-saved-project";

interface EditorContextValue {
  docState: EditorDocumentState;
  pdfDoc: PDFDocumentProxy | null;
  pdfBytes: ArrayBuffer | null;
  isLoaded: boolean;
  isLoading: boolean;
  loadError: string | null;

  activeTool: ToolType;
  setActiveTool: (tool: ToolType) => void;

  selectedLayerId: string | null;
  setSelectedLayerId: (id: string | null) => void;

  sidebarTab: SidebarTab;
  setSidebarTab: (tab: SidebarTab) => void;

  viewport: ViewportState;
  setZoom: (zoom: number) => void;
  setFitWidth: (fit: boolean) => void;
  setCurrentPage: (page: number) => void;

  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;

  loadFile: (file: File) => Promise<void>;
  addLayer: (layer: AnyLayer) => void;
  updateLayer: (id: string, updates: LayerUpdate, record?: boolean) => void;
  deleteLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;

  rotatePage: (pageId: string, delta: number) => void;
  deletePage: (pageId: string) => void;
  restorePage: (pageId: string) => void;
  reorderPages: (fromIndex: number, toIndex: number) => void;

  exportPdf: () => Promise<Uint8Array>;
  saveProject: () => Promise<boolean>;
  hasSavedProject: () => boolean;
  loadSavedProject: () => Promise<boolean>;
  resetEditor: () => void;
}

const EditorContext = createContext<EditorContextValue | undefined>(
  undefined
);

export function EditorProvider({ children }: { children: ReactNode }) {
  const history = useHistory<EditorDocumentState>(EMPTY_STATE);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTool, setActiveTool] = useState<ToolType>("select");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("pages");
  const [viewport, setViewport] = useState<ViewportState>({
    zoom: 1,
    fitWidth: true,
    currentPage: 1,
  });

  const buildPagesFromDoc = useCallback(
    async (doc: PDFDocumentProxy): Promise<PageState[]> => {
      const pages: PageState[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const { width, height } = await getPageDimensions(doc, i);
        pages.push({
          id: uuidv4(),
          originalIndex: i - 1,
          rotation: 0,
          deleted: false,
          width,
          height,
        });
      }
      return pages;
    },
    []
  );

  const loadFile = useCallback(
    async (file: File) => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const buffer = await readFileAsArrayBuffer(file);
        const doc = await loadPdfDocument(buffer.slice(0));
        const pages = await buildPagesFromDoc(doc);

        // Convert the PDF's existing text runs into editable layers.
        // Each original text run is marked with isOriginal so the exporter
        // can cover the source glyphs before drawing the edited text.
        const extractedLayers: AnyLayer[] = [];
        for (let i = 0; i < pages.length; i++) {
          const runs = await extractPageText(doc, i + 1);
          for (const run of runs) {
            extractedLayers.push({
              id: uuidv4(),
              type: "text",
              pageIndex: i,
              x: run.x,
              y: run.y,
              width: Math.max(run.width + 4, 20),
              height: Math.max(run.height + 4, run.fontSize * 1.35),
              rotation: 0,
              opacity: 1,
              zIndex: extractedLayers.length,
              locked: false,
              visible: true,
              text: run.text,
              fontSize: run.fontSize,
              color: "#111111",
              fontWeight: run.fontWeight,
              fontStyle: run.fontStyle,
              fontFamily: run.fontFamily,
              align: "left",
              isOriginal: true,
            });
          }
        }

        setPdfDoc(doc);
        setPdfBytes(buffer);
        history.reset({
          fileName: file.name,
          pages,
          layers: extractedLayers,
        });
        setViewport({ zoom: 1, fitWidth: true, currentPage: 1 });
        setSelectedLayerId(null);
        setActiveTool("select");
        setIsLoaded(true);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : "Failed to load PDF file."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [buildPagesFromDoc, history]
  );

  const addLayer = useCallback(
    (layer: AnyLayer) => {
      history.set((prev) => ({
        ...prev,
        layers: [...prev.layers, layer],
      }));
      setSelectedLayerId(layer.id);
    },
    [history]
  );

  const updateLayer = useCallback(
    (id: string, updates: LayerUpdate, record = true) => {
      history.set((prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === id ? ({ ...l, ...updates } as AnyLayer) : l
        ),
      }), record);
    },
    [history]
  );

  const deleteLayer = useCallback(
    (id: string) => {
      history.set((prev) => ({
        ...prev,
        layers: prev.layers.filter((l) => l.id !== id),
      }));
      setSelectedLayerId((cur) => (cur === id ? null : cur));
    },
    [history]
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      history.set((prev) => {
        const original = prev.layers.find((l) => l.id === id);
        if (!original) return prev;
        const copy: AnyLayer = {
          ...original,
          id: uuidv4(),
          x: original.x + 16,
          y: original.y + 16,
          zIndex: prev.layers.length,
        };
        return { ...prev, layers: [...prev.layers, copy] };
      });
    },
    [history]
  );

  const rotatePage = useCallback(
    (pageId: string, delta: number) => {
      history.set((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === pageId
            ? { ...p, rotation: (((p.rotation + delta) % 360) + 360) % 360 }
            : p
        ),
      }));
    },
    [history]
  );

  const deletePage = useCallback(
    (pageId: string) => {
      history.set((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === pageId ? { ...p, deleted: true } : p
        ),
      }));
    },
    [history]
  );

  const restorePage = useCallback(
    (pageId: string) => {
      history.set((prev) => ({
        ...prev,
        pages: prev.pages.map((p) =>
          p.id === pageId ? { ...p, deleted: false } : p
        ),
      }));
    },
    [history]
  );

  const reorderPages = useCallback(
    (fromIndex: number, toIndex: number) => {
      history.set((prev) => {
        const next = [...prev.pages];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return { ...prev, pages: next };
      });
    },
    [history]
  );

  const exportPdf = useCallback(async (): Promise<Uint8Array> => {
    if (!pdfBytes) throw new Error("No PDF loaded.");
    return buildExportedPdf(pdfBytes, history.state);
  }, [pdfBytes, history.state]);

  const saveProject = useCallback(async (): Promise<boolean> => {
    if (!pdfBytes) return false;
    try {
      const bytesArray = Array.from(new Uint8Array(pdfBytes));
      const payload = {
        fileName: history.state.fileName,
        pages: history.state.pages,
        layers: history.state.layers,
        pdfBytesBase64: btoa(
          bytesArray.map((b) => String.fromCharCode(b)).join("")
        ),
        savedAt: Date.now(),
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }, [pdfBytes, history.state]);

  const hasSavedProject = useCallback((): boolean => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SAVE_KEY) !== null;
  }, []);

  const loadSavedProject = useCallback(async (): Promise<boolean> => {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const payload = JSON.parse(raw) as {
        fileName: string;
        pages: PageState[];
        layers: AnyLayer[];
        pdfBytesBase64: string;
      };
      const binary = atob(payload.pdfBytesBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

      const doc = await loadPdfDocument(bytes.slice(0));
      setPdfDoc(doc);
      setPdfBytes(bytes.buffer.slice(0) as ArrayBuffer);
      history.reset({
        fileName: payload.fileName,
        pages: payload.pages,
        layers: payload.layers,
      });
      setIsLoaded(true);
      setViewport({ zoom: 1, fitWidth: true, currentPage: 1 });
      return true;
    } catch {
      return false;
    }
  }, [history]);

  const resetEditor = useCallback(() => {
    setPdfDoc(null);
    setPdfBytes(null);
    setIsLoaded(false);
    setLoadError(null);
    history.reset(EMPTY_STATE);
    setSelectedLayerId(null);
    setActiveTool("select");
  }, [history]);

  const setZoom = useCallback((zoom: number) => {
    setViewport((prev) => ({
      ...prev,
      zoom: Math.min(4, Math.max(0.25, zoom)),
      fitWidth: false,
    }));
  }, []);

  const setFitWidth = useCallback((fit: boolean) => {
    setViewport((prev) => ({ ...prev, fitWidth: fit }));
  }, []);

  const setCurrentPage = useCallback((page: number) => {
    setViewport((prev) => ({ ...prev, currentPage: page }));
  }, []);

  const value = useMemo<EditorContextValue>(
    () => ({
      docState: history.state,
      pdfDoc,
      pdfBytes,
      isLoaded,
      isLoading,
      loadError,
      activeTool,
      setActiveTool,
      selectedLayerId,
      setSelectedLayerId,
      sidebarTab,
      setSidebarTab,
      viewport,
      setZoom,
      setFitWidth,
      setCurrentPage,
      canUndo: history.canUndo,
      canRedo: history.canRedo,
      undo: history.undo,
      redo: history.redo,
      loadFile,
      addLayer,
      updateLayer,
      deleteLayer,
      duplicateLayer,
      rotatePage,
      deletePage,
      restorePage,
      reorderPages,
      exportPdf,
      saveProject,
      hasSavedProject,
      loadSavedProject,
      resetEditor,
    }),
    [
      history.state,
      history.canUndo,
      history.canRedo,
      history.undo,
      history.redo,
      pdfDoc,
      pdfBytes,
      isLoaded,
      isLoading,
      loadError,
      activeTool,
      selectedLayerId,
      sidebarTab,
      viewport,
      setZoom,
      setFitWidth,
      setCurrentPage,
      loadFile,
      addLayer,
      updateLayer,
      deleteLayer,
      duplicateLayer,
      rotatePage,
      deletePage,
      restorePage,
      reorderPages,
      exportPdf,
      saveProject,
      hasSavedProject,
      loadSavedProject,
      resetEditor,
    ]
  );

  return (
    <EditorContext.Provider value={value}>{children}</EditorContext.Provider>
  );
}

export function useEditor(): EditorContextValue {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used within EditorProvider");
  return ctx;
}
