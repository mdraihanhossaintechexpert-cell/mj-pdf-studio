export const FONT_FAMILIES = ["Helvetica", "Times-Roman", "Courier"] as const;
export type FontFamilyKey = (typeof FONT_FAMILIES)[number];

const CSS_FONT_STACKS: Record<FontFamilyKey, string> = {
  Helvetica: "Helvetica, Arial, sans-serif",
  "Times-Roman": "'Times New Roman', Times, serif",
  Courier: "'Courier New', Courier, monospace",
};

export function toCssFontFamily(fontFamily: string): string {
  return CSS_FONT_STACKS[fontFamily as FontFamilyKey] ?? CSS_FONT_STACKS.Helvetica;
}

export const FONT_OPTIONS: { value: FontFamilyKey; label: string }[] = [
  { value: "Helvetica", label: "Helvetica" },
  { value: "Times-Roman", label: "Times Roman" },
  { value: "Courier", label: "Courier" },
];
