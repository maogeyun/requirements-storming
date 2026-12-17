/**
 * War-Room Pop v2.0 tokens. CSS + SVG only; hard edges, no blur shadows.
 * Lime is reserved for selection stroke/glow, milestone bar, and primary CTA.
 */
export const WARROOM_TOKENS = {
  bgTable: "#131826",
  bgTableGrid: "#1E263D",
  bgHudPanel: "#1B2236",
  hardEdge: "#0B0E17",
  surfaceCard: "#F7F4EB",
  inkPrimary: "#14161F",
  inkSecondary: "rgba(20, 22, 31, 0.72)",
  inkMeta: "#5E6472",
  accentLime: "#C8FF00",
  accentCrimson: "#FF3B30",
  accentOrange: "#FF6B00",
  accentCobalt: "#2E6BFF",
  accentTeal: "#00C2A8",
  accentViolet: "#7B61FF",
  hudShadow: "4px 4px 0 #0B0E17",
  cardShadow: "4px 5px 0 rgba(11, 14, 23, 0.85)",
  gridStepPx: 40,
  tableWidth: 1440,
  tableHeight: 900,
  hudWidth: 240,
} as const;

export const WARROOM_BANNED_COLORS = [
  "#2C3036",
  "#0B3D2E",
  "#0b3d2e",
  "#145A40",
  "#145a40",
] as const;

export const WARROOM_RARITY_GEMS = {
  N: { kind: "dot" as const, fill: "#9AA0AE" },
  R: { kind: "ring" as const, fill: "transparent", stroke: "#FFFFFF", strokeWidthPx: 2 },
  E: { kind: "diamond" as const, fill: "#FF6B00", stroke: "#14161F", strokeWidthPx: 1 },
} as const;
