export type ThemeId =
  | "linen"
  | "blossom"
  | "thistle"
  | "mocha"
  | "french"
  | "shadow"
  | "clay"
  | "icy"
  | "gunmetal"
  | "oldpaper";

export type Theme = {
  id: ThemeId;
  name: string;
  hex: string;
  /** Small swatch trio: paper, ink, accent — rendered in the picker. */
  swatch: [string, string, string];
};

/** The first entry is always the default theme. */
export const THEMES: Theme[] = [
  { id: "linen", name: "Soft Linen", hex: "#F5F1E6", swatch: ["#F5F1E6", "#2B2724", "#6B2C22"] },
  {
    id: "blossom",
    name: "Cherry Blossom",
    hex: "#F9A8BB",
    swatch: ["#FDEBEF", "#332927", "#C24B62"],
  },
  { id: "thistle", name: "Thistle", hex: "#D6C8DF", swatch: ["#F2ECF6", "#2C2833", "#6E4E86"] },
  { id: "mocha", name: "Deep Mocha", hex: "#332927", swatch: ["#332927", "#F2EBE6", "#D4AA7D"] },
  { id: "french", name: "French Blue", hex: "#213F95", swatch: ["#EDF0FA", "#1B2340", "#213F95"] },
  { id: "shadow", name: "Shadow Grey", hex: "#272727", swatch: ["#272727", "#F2F2F2", "#F9A8BB"] },
  { id: "clay", name: "Sandy Clay", hex: "#D4AA7D", swatch: ["#EFDFC7", "#2A2320", "#8A5A32"] },
  { id: "icy", name: "Icy Blue", hex: "#A4D8FF", swatch: ["#E9F3FE", "#20262F", "#1F5C9B"] },
  { id: "gunmetal", name: "Gunmetal", hex: "#35393C", swatch: ["#35393C", "#F1F2F3", "#A4D8FF"] },
  { id: "oldpaper", name: "Old Paper", hex: "#E0C9A6", swatch: ["#E0C9A6", "#2B2317", "#7A3B22"] },
];

export const DEFAULT_THEME: ThemeId = THEMES[0]!.id;
export const THEME_STORAGE_KEY = "forever-notes:theme";
export const themeClass = (id: ThemeId) => `theme-${id}`;

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}
