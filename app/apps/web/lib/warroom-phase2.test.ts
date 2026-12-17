import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getCardFace } from "@rs/game-data";
import { describe, expect, it } from "vitest";
import { WARROOM_ICON_IDS } from "../app/play/warroom-icon-catalog";
import {
  cardFaceKeyNumber,
  EVENT_KEY_MARKS,
  rarityGemKind,
  REQ_PROGRESS_NUMBER_SHIFT_PX,
  shellForCardId,
  showsRarityGem,
  WARROOM_ACTION_IDS,
  WARROOM_CARD_ICON_IDS,
  WARROOM_EVENT_IDS,
  WARROOM_OKR_IDS,
  WARROOM_REQ_IDS,
  WARROOM_SHELL_HEADER,
  WARROOM_STATUS_IDS,
} from "../app/play/warroom-chrome";
import { WARROOM_RARITY_GEMS } from "../app/warroom-tokens";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const iconDir = join(webRoot, "design-assets/warroom-pop-phase2/icons");
const cssPath = join(webRoot, "app/warroom.css");
const catalogPath = join(webRoot, "app/play/warroom-icon-catalog.ts");
const cardsPath = join(webRoot, "app/play/warroom-cards.tsx");
const iconsPath = join(webRoot, "app/play/warroom-icons.tsx");

const EMOJI = /\p{Extended_Pictographic}/u;

describe("War-Room Pop Phase 2 · 48+1 card faces", () => {
  it("locks the 48 icon ids 1:1 with action/event/okr/demand/status inventory", () => {
    expect(WARROOM_ICON_IDS).toHaveLength(48);
    expect([...WARROOM_CARD_ICON_IDS]).toEqual([...WARROOM_ICON_IDS]);
    expect(WARROOM_ACTION_IDS).toHaveLength(23);
    expect(WARROOM_EVENT_IDS).toHaveLength(9);
    expect(WARROOM_OKR_IDS).toHaveLength(6);
    expect(WARROOM_REQ_IDS).toHaveLength(6);
    expect(WARROOM_STATUS_IDS).toEqual(["Bug", "个人债", "公共债", "垫底"]);
    expect(new Set(WARROOM_ICON_IDS).size).toBe(48);
  });

  it("ships 48 cleaned SVG files plus the card back, all ink #14161F", () => {
    expect(existsSync(iconDir)).toBe(true);
    const files = readdirSync(iconDir).filter((name) => name.endsWith(".svg")).sort();
    expect(files).toHaveLength(49);
    expect(files).toContain("CARD_BACK.svg");
    const catalog = readFileSync(catalogPath, "utf8");
    const icons = readFileSync(iconsPath, "utf8");
    expect(icons).not.toMatch(EMOJI);
    expect(catalog).not.toMatch(EMOJI);
    expect(icons.toLowerCase()).not.toContain("cdn");
    expect(catalog.toLowerCase()).not.toContain("placeholder");

    for (const id of WARROOM_ICON_IDS) {
      const svg = readFileSync(join(iconDir, `${id}.svg`), "utf8");
      expect(svg).toContain('viewBox="0 0 32 32"');
      expect(svg).toContain("#14161F");
      const colors = svg.match(/#[0-9A-Fa-f]{3,8}/g) ?? [];
      expect(colors.every((color) => color.toUpperCase() === "#14161F")).toBe(true);
      expect(svg.toLowerCase()).not.toContain("<image");
      expect(svg).not.toMatch(EMOJI);
      expect(catalog).toContain(`"${id}"`);
    }

    const back = readFileSync(join(iconDir, "CARD_BACK.svg"), "utf8");
    expect(back).toContain("#C8FF00");
    expect(back).toContain("#131826");
    expect(back).not.toMatch(/<(text|image)\b/);
  });

  it("maps action shells, rarity gems, and header colors", () => {
    const expectedHeader: Record<string, string> = {};
    for (const id of WARROOM_ACTION_IDS) {
      const shell = shellForCardId(id);
      expectedHeader[id] = WARROOM_SHELL_HEADER[shell];
      expect(showsRarityGem(shell)).toBe(true);
      expect(rarityGemKind(shell, "N")).toBe("N");
    }
    expect(shellForCardId("S-01")).toBe("skill");
    expect(shellForCardId("B-05")).toBe("boost");
    expect(shellForCardId("C-01")).toBe("collab");
    expect(shellForCardId("C-14")).toBe("interact");
    expect(WARROOM_SHELL_HEADER.skill).toBe("#2E6BFF");
    expect(WARROOM_SHELL_HEADER.boost).toBe("#FF6B00");
    expect(WARROOM_SHELL_HEADER.collab).toBe("#00C2A8");
    expect(WARROOM_SHELL_HEADER.interact).toBe("#FF3B30");
    expect(rarityGemKind(shellForCardId("B-05"), "E")).toBe("E");
    expect(WARROOM_RARITY_GEMS.E).toEqual({
      kind: "diamond",
      fill: "#FF6B00",
      stroke: "#14161F",
      strokeWidthPx: 1,
    });
    const css = readFileSync(cssPath, "utf8");
    expect(css).toMatch(/\.wr-gem-e \{[\s\S]*border: 1px solid #14161f;/);
    expect(expectedHeader["S-01"]).toBe("#2E6BFF");
    expect(expectedHeader["B-01"]).toBe("#FF6B00");
    expect(expectedHeader["C-01"]).toBe("#00C2A8");
    expect(expectedHeader["C-12"]).toBe("#FF3B30");
  });

  it("keeps events and OKR at Rarity=None with no gems", () => {
    for (const id of [...WARROOM_EVENT_IDS, ...WARROOM_OKR_IDS]) {
      const shell = shellForCardId(id);
      expect(showsRarityGem(shell)).toBe(false);
      expect(rarityGemKind(shell, "E")).toBeNull();
      expect(rarityGemKind(shell, "R")).toBeNull();
      expect(rarityGemKind(shell, "N")).toBeNull();
    }
    expect(WARROOM_SHELL_HEADER.event).toBe("#FF3B30");
    expect(WARROOM_SHELL_HEADER.okr).toBe("#7B61FF");
    expect(EVENT_KEY_MARKS["E-02"]).toBe("▲");
    expect(EVENT_KEY_MARKS["E-03"]).toBe("||");
    expect(EVENT_KEY_MARKS["E-05"]).toBe("1R");
    expect(EVENT_KEY_MARKS["E-08"]).toBe("1R");
    expect(cardFaceKeyNumber("E-01")).toBe("—");
    expect(cardFaceKeyNumber("O-01")).toBe("+4");
    expect(cardFaceKeyNumber("O-06")).toBe("+5");
  });

  it("locks demand stars, R-06 shortDesc, and the +4px progress-number shift", () => {
    expect(cardFaceKeyNumber("R-01")).toBe("★");
    expect(cardFaceKeyNumber("R-02")).toBe("★★★");
    expect(cardFaceKeyNumber("R-03")).toBe("★★");
    expect(cardFaceKeyNumber("R-04")).toBe("★★★");
    expect(cardFaceKeyNumber("R-05")).toBe("★★");
    expect(cardFaceKeyNumber("R-06")).toBe("★★★");
    expect(getCardFace("R-06")?.shortDesc).toBe("开局3公共债，跨M2奖惩");
    expect(REQ_PROGRESS_NUMBER_SHIFT_PX).toBe(4);
    const css = readFileSync(cssPath, "utf8");
    expect(css).toMatch(/\.wr-req-node em \{[\s\S]*margin-top: 12px;/);
    const cards = readFileSync(cardsPath, "utf8");
    expect(cards).toContain("data-req-num-shift");
    expect(cards).toContain("REQ_PROGRESS_NUMBER_SHIFT_PX");
  });

  it("locks status chip labels and card-back emblem mapping", () => {
    const cards = readFileSync(cardsPath, "utf8");
    const icons = readFileSync(iconsPath, "utf8");
    const css = readFileSync(cssPath, "utf8");
    expect(cards).toContain("WarRoomStatusChip");
    expect(cards).toContain("wr-chip-last");
    expect(icons).toContain('data-icon="CARD_BACK"');
    expect(css).toContain(".wr-chip-last");
    expect(css).toContain("border: 8px solid #ff3b30");
    expect(css).toContain("border: 8px solid #5e6472");
    expect(shellForCardId("Bug")).toBe("status-bug");
    expect(shellForCardId("垫底")).toBe("status-debt");
    expect(shellForCardId("CARD_BACK")).toBe("back");
  });
});
