import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CARD_FACE_VISUAL_LOCKS, getCardFace } from "@rs/game-data";
import { describe, expect, it } from "vitest";
import {
  isSelectionOverlayOpen,
  rarityGemKind,
  reqProgressFillPercent,
  selectionStrokeOpacity,
  shellForCardId,
  showsRarityGem,
  WARROOM_CARD_ICON_IDS,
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
    expect(css).toContain("overflow: visible");
    expect(css).toContain("outline: 3px solid #c8ff00");
    expect(css).toContain(".wr-hud-btn");
    expect(css).toContain("box-shadow: 0 4px 0 #0b0e17");
    expect(css).toContain(".forced-window.catch-up.war-ritual");
    expect(css).toContain("background: rgba(19, 24, 38, 0.78)");
  });

  it("keeps the requirement track empty at 0 progress", () => {
    expect(reqProgressFillPercent(0, 200)).toBe(0);
    expect(reqProgressFillPercent(0, 100)).toBe(0);
    expect(reqProgressFillPercent(40, 200)).toBe(20);
    const css = readFileSync(cssPath, "utf8");
    expect(css).toContain(".wr-req-track");
    expect(css).toMatch(/\.wr-req-track \{[\s\S]*background: #1e263d;/);
  });

  it("gives each action card a unique semantic icon id", () => {
    expect(new Set(WARROOM_CARD_ICON_IDS).size).toBe(WARROOM_CARD_ICON_IDS.length);
    const catalog = readFileSync(join(webRoot, "app/play/warroom-icon-catalog.ts"), "utf8");
    const icons = readFileSync(join(webRoot, "app/play/warroom-icons.tsx"), "utf8");
    expect(icons).toContain("data-icon={iconId}");
    for (const id of WARROOM_CARD_ICON_IDS.slice(0, 23)) {
      expect(catalog).toContain(`"${id}"`);
    }
  });
});
