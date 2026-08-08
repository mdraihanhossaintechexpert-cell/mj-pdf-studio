"use client";

import { FiLayers, FiFileText, FiSliders } from "react-icons/fi";
import { useEditor } from "@/context/EditorContext";
import { PageThumbnails } from "@/components/pdfEditor/PageThumbnails";
import { LayersPanel } from "@/components/pdfEditor/LayersPanel";
import { PropertiesPanel } from "@/components/pdfEditor/PropertiesPanel";
import { cn } from "@/lib/utils/cn";
import type { SidebarTab } from "@/types/editor";

const TABS: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
  { id: "pages", label: "Pages", icon: <FiFileText size={15} /> },
  { id: "layers", label: "Layers", icon: <FiLayers size={15} /> },
  { id: "properties", label: "Properties", icon: <FiSliders size={15} /> },
];

export function EditorSidebar() {
  const { sidebarTab, setSidebarTab } = useEditor();

  return (
    <div className="flex h-full w-72 shrink-0 flex-col border-r border-royal-100 dark:border-white/10 bg-white/60 dark:bg-royal-950/40 backdrop-blur-xl">
      <div className="flex border-b border-royal-100 dark:border-white/10 p-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSidebarTab(tab.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors",
              sidebarTab === tab.id
                ? "bg-royal-gradient text-white shadow-royal-glow"
                : "text-royal-500 hover:bg-royal-100/60 dark:text-royal-300 dark:hover:bg-white/10"
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-hidden">
        {sidebarTab === "pages" && <PageThumbnails />}
        {sidebarTab === "layers" && <LayersPanel />}
        {sidebarTab === "properties" && <PropertiesPanel />}
      </div>
    </div>
  );
}
