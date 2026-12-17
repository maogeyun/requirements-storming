import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CARD_FACE_VISUAL_LOCKS, getCardFace } from "@rs/game-data";
import { describe, expect, it } from "vitest";
import {
  isSelectionOverlayOpen,
  rarityGemKind,
  selectionStrokeOpacity,
  shellForCardId,
  showsRarityGem,
} from "../app/play/warroom-chrome";
import { WARROOM_BANNED_COLORS, WARROOM_TOKENS } from "../app/warroom-tokens";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const cssPath = join(webRoot, "app/warroom.css");
const globalsPath = join(webRoot, "app/globals.css");

describe("War-Room Pop v2.0", () => {
  it("locks v2.0 table / HUD / card / ink / accent tokens", () => {
    expect(WARROOM_TOKENS).toMatchObject({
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
      gridStepPx: 40,
    });
    const css = readFileSync(cssPath, "utf8");
    expect(css).toContain("--bg-table: #131826");
    expect(css).toContain("--bg-table-grid: #1e263d");
    expect(css).toContain("background-size: 40px 40px");
    expect(css).toContain("--accent-lime: #c8ff00");
    expect(css).not.toContain("backdrop-filter");
    for (const banned of WARROOM_BANNED_COLORS) {
      expect(css.toLowerCase()).not.toContain(banned.toLowerCase());
    }
    const globals = readFileSync(globalsPath, "utf8");
    expect(css).toContain("--surface-card: #f7f4eb");
    expect(globals.includes("backdrop-filter")).toBe(true);
  });

  it("locks R-06 shortDesc to the M2 reward/punish line", () => {
    expect(getCardFace("R-06")?.shortDesc).toBe("开局3公共债，跨M2奖惩");
    expect(CARD_FACE_VISUAL_LOCKS.faceFill).toBe("#F7F4EB");
  });

  it("shows rarity gems only on action shells; E and O never show gems", () => {
    expect(showsRarityGem("skill")).toBe(true);
    expect(showsRarityGem("boost")).toBe(true);
    expect(showsRarityGem("collab")).toBe(true);
    expect(showsRarityGem("interact")).toBe(true);
    expect(showsRarityGem("event")).toBe(false);
    expect(showsRarityGem("okr")).toBe(false);
    expect(showsRarityGem("req")).toBe(false);
    expect(rarityGemKind(shellForCardId("E-03"), "E")).toBeNull();
    expect(rarityGemKind(shellForCardId("O-02"), "R")).toBeNull();
    expect(rarityGemKind(shellForCardId("S-01"), "N")).toBe("N");
    expect(rarityGemKind(shellForCardId("B-05"), "E")).toBe("E");
    expect(shellForCardId("C-01")).toBe("collab");
    expect(shellForCardId("C-14")).toBe("interact");
  });

  it("hides underlying selection stroke at opacity 0 while any overlay is open", () => {
    expect(selectionStrokeOpacity(false)).toBe(1);
    expect(selectionStrokeOpacity(true)).toBe(0);
    expect(
      isSelectionOverlayOpen({
        forced: true,
        sprintSwitch: false,
        settlement: false,
        tableDetail: false,
        perfBar: false,
        darkMarkReveal: false,
      }),
    ).toBe(true);
    expect(
      isSelectionOverlayOpen({
        forced: false,
        sprintSwitch: false,
        settlement: false,
        tableDetail: false,
        perfBar: false,
        darkMarkReveal: true,
      }),
    ).toBe(true);
    const css = readFileSync(cssPath, "utf8");
    expect(css).toContain(".war-table.overlay-open .hand-card.selected .wr-select-stroke");
    expect(css).toMatch(
      /\.war-table\.overlay-open \.hand-card\.selected \.wr-select-stroke \{\s*opacity: 0;/,
    );
  });
});
