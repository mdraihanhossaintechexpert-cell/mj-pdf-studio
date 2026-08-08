"use client";

import { FiBold, FiItalic, FiAlignLeft, FiAlignCenter, FiAlignRight } from "react-icons/fi";
import { useEditor } from "@/context/EditorContext";
import { cn } from "@/lib/utils/cn";
import { FONT_OPTIONS } from "@/lib/utils/fonts";
import type { TextLayer, ImageLayer, HighlightLayer, DrawLayer } from "@/types/editor";

const COLOR_SWATCHES = [
  "#141650",
  "#3b3fd4",
  "#d4af37",
  "#dc2626",
  "#059669",
  "#000000",
  "#ffffff",
  "#fbbf24",
];

export function PropertiesPanel() {
  const { docState, selectedLayerId, updateLayer } = useEditor();
  const layer = docState.layers.find((l) => l.id === selectedLayerId);

  if (!layer) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-sm text-royal-400 dark:text-royal-400">
          Select a layer on the page to edit its properties.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-4">
      <PropertySection title="Transform">
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="X"
            value={Math.round(layer.x)}
            onChange={(v) => updateLayer(layer.id, { x: v })}
          />
          <NumberField
            label="Y"
            value={Math.round(layer.y)}
            onChange={(v) => updateLayer(layer.id, { y: v })}
          />
          <NumberField
            label="Width"
            value={Math.round(layer.width)}
            onChange={(v) => updateLayer(layer.id, { width: v })}
          />
          <NumberField
            label="Height"
            value={Math.round(layer.height)}
            onChange={(v) => updateLayer(layer.id, { height: v })}
          />
          <NumberField
            label="Rotation"
            value={layer.rotation}
            onChange={(v) => updateLayer(layer.id, { rotation: v })}
          />
        </div>
      </PropertySection>

      <PropertySection title="Opacity">
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={layer.opacity}
          onChange={(e) =>
            updateLayer(layer.id, { opacity: parseFloat(e.target.value) }, false)
          }
          className="w-full accent-royal-600"
        />
      </PropertySection>

      {layer.type === "text" && (
        <TextProperties
          layer={layer as TextLayer}
          onUpdate={(updates) => updateLayer(layer.id, updates)}
        />
      )}

      {(layer.type === "highlight" || layer.type === "draw") && (
        <PropertySection title="Color">
          <ColorSwatches
            value={(layer as HighlightLayer | DrawLayer).color}
            onChange={(color) => updateLayer(layer.id, { color })}
          />
        </PropertySection>
      )}

      {layer.type === "draw" && (
        <PropertySection title="Stroke Width">
          <NumberField
            label="Width"
            value={(layer as DrawLayer).strokeWidth}
            onChange={(v) => updateLayer(layer.id, { strokeWidth: v })}
          />
        </PropertySection>
      )}

      {layer.type === "image" && (
        <PropertySection title="Image">
          <p className="text-xs text-royal-400">
            Original size: {(layer as ImageLayer).naturalWidth} ×{" "}
            {(layer as ImageLayer).naturalHeight}px
          </p>
        </PropertySection>
      )}
    </div>
  );
}

function TextProperties({
  layer,
  onUpdate,
}: {
  layer: TextLayer;
  onUpdate: (updates: Partial<TextLayer>) => void;
}) {
  return (
    <>
      <PropertySection title="Font">
        <label className="mb-2 flex flex-col gap-1">
          <span className="text-[11px] text-royal-400">Family</span>
          <select
            value={layer.fontFamily}
            onChange={(e) => onUpdate({ fontFamily: e.target.value })}
            className="rounded-lg border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-2 py-1.5 text-xs text-royal-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-royal-400"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <NumberField
          label="Size"
          value={layer.fontSize}
          onChange={(v) => onUpdate({ fontSize: Math.max(6, v) })}
        />
        <div className="mt-2 flex gap-1.5">
          <ToggleIconButton
            active={layer.fontWeight === "bold"}
            onClick={() =>
              onUpdate({ fontWeight: layer.fontWeight === "bold" ? "normal" : "bold" })
            }
            icon={<FiBold size={14} />}
          />
          <ToggleIconButton
            active={layer.fontStyle === "italic"}
            onClick={() =>
              onUpdate({
                fontStyle: layer.fontStyle === "italic" ? "normal" : "italic",
              })
            }
            icon={<FiItalic size={14} />}
          />
          <div className="mx-1 h-7 w-px bg-royal-200 dark:bg-white/10" />
          <ToggleIconButton
            active={layer.align === "left"}
            onClick={() => onUpdate({ align: "left" })}
            icon={<FiAlignLeft size={14} />}
          />
          <ToggleIconButton
            active={layer.align === "center"}
            onClick={() => onUpdate({ align: "center" })}
            icon={<FiAlignCenter size={14} />}
          />
          <ToggleIconButton
            active={layer.align === "right"}
            onClick={() => onUpdate({ align: "right" })}
            icon={<FiAlignRight size={14} />}
          />
        </div>
      </PropertySection>

      <PropertySection title="Text Color">
        <ColorSwatches value={layer.color} onChange={(color) => onUpdate({ color })} />
      </PropertySection>
    </>
  );
}

function PropertySection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-royal-400 dark:text-royal-500">
        {title}
      </p>
      {children}
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] text-royal-400">{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="rounded-lg border border-royal-100 dark:border-white/10 bg-white/70 dark:bg-white/5 px-2 py-1.5 text-xs text-royal-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-royal-400"
      />
    </label>
  );
}

function ColorSwatches({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {COLOR_SWATCHES.map((color) => (
        <button
          key={color}
          onClick={() => onChange(color)}
          className={cn(
            "h-6 w-6 rounded-full border-2 transition-transform hover:scale-110",
            value === color
              ? "border-royal-500 ring-2 ring-offset-1 ring-royal-300"
              : "border-white/60 dark:border-white/20"
          )}
          style={{ backgroundColor: color }}
          aria-label={`Set color ${color}`}
        />
      ))}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-8 cursor-pointer rounded border border-royal-100 dark:border-white/10 bg-transparent"
      />
    </div>
  );
}

function ToggleIconButton({
  active,
  onClick,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
        active
          ? "bg-royal-gradient text-white"
          : "bg-royal-50 dark:bg-white/5 text-royal-500 dark:text-royal-300 hover:bg-royal-100 dark:hover:bg-white/10"
      )}
    >
      {icon}
    </button>
  );
}
