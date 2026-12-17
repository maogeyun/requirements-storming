import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  actionCards,
  CARD_BACK_ID,
  CARD_FACE_FRAMES,
  CARD_FACE_REFERENCE_PNGS,
  CARD_FACE_SHORT_DESC_MAX,
  CARD_FACE_STATUS_IDS,
  CARD_FACE_STATUS_SHORT_DESC_MAX,
  CARD_FACE_VISUAL_LOCKS,
  cardFaces,
  cardFaceShortDesc,
  eventCards,
  getCardFace,
  listDeckCardFaces,
  listFaceCards,
  okrCards,
  requirementCards,
} from "@rs/game-data";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const handoffDir = join(webRoot, "design-assets/card-faces");
const referenceDir = join(handoffDir, "reference");
const descSourcePath = join(handoffDir, "source/desc.json");
const inventoryPath = join(webRoot, "../../packages/game-data/src/data/card-faces.json");

const EXPECTED_ACTION_IDS = [
  "S-01",
  "S-02",
  "S-03",
  "S-04",
  "S-05",
  "S-06",
  "S-07",
  "S-08",
  "B-01",
  "B-02",
  "B-03",
  "B-04",
  "B-05",
  "C-01",
  "C-02",
  "C-03",
  "C-04",
  "C-05",
  "C-06",
  "C-07",
  "C-12",
  "C-13",
  "C-14",
] as const;

const FORBIDDEN_ACTION_IDS = ["C-08", "C-09", "C-10", "C-11"] as const;

function sorted(ids: readonly string[]): string[] {
  return [...ids].sort();
}

describe("48+1 workplace card-face handoff", () => {
  it("keeps 44 deck ids 1:1 with the four game-data tables", () => {
    const tableIds = [
      ...actionCards.map((card) => card.id),
      ...eventCards.map((card) => card.id),
      ...requirementCards.map((card) => card.id),
      ...okrCards.map((card) => card.id),
    ];
    const deckFaces = listDeckCardFaces();
    expect(actionCards.map((card) => card.id)).toEqual([...EXPECTED_ACTION_IDS]);
    expect(tableIds).toHaveLength(44);
    expect(deckFaces).toHaveLength(44);
    expect(sorted(deckFaces.map((card) => card.cardId))).toEqual(sorted(tableIds));
    expect(new Set(deckFaces.map((card) => card.cardId)).size).toBe(44);
    for (const banned of FORBIDDEN_ACTION_IDS) {
      expect(tableIds).not.toContain(banned);
      expect(getCardFace(banned)).toBeUndefined();
    }
  });

  it("adds 4 status markers and 1 back for 48+1", () => {
    const faces = listFaceCards();
    const status = cardFaces.filter((card) => card.group === "status");
    const back = cardFaces.filter((card) => card.group === "back");
    expect(faces).toHaveLength(48);
    expect(status.map((card) => card.cardId)).toEqual([...CARD_FACE_STATUS_IDS]);
    expect(back).toHaveLength(1);
    expect(back[0]?.cardId).toBe(CARD_BACK_ID);
    expect(back[0]?.shortDesc).toBeNull();
    expect(cardFaces).toHaveLength(49);
    expect(new Set(cardFaces.map((card) => card.cardId)).size).toBe(49);
  });

  it("locks frame sizes, including requirement landscape milestones", () => {
    for (const card of cardFaces) {
      switch (card.group) {
        case "action":
        case "event":
        case "okr":
        case "back":
          expect(card.frame).toEqual(CARD_FACE_FRAMES.portrait);
          break;
        case "requirement":
          expect(card.frame).toEqual(CARD_FACE_FRAMES.requirement);
          expect(card.frame.milestones).toEqual([40, 100, 160, 200]);
          break;
        case "status":
          expect(card.frame).toEqual(CARD_FACE_FRAMES.status);
          break;
        default: {
          const exhaustive: never = card;
          throw new Error(`Unhandled card face: ${JSON.stringify(exhaustive)}`);
        }
      }
    }
  });

  it("keeps every face shortDesc single-line, non-empty, and within the length cap", () => {
    const descSource = JSON.parse(readFileSync(descSourcePath, "utf8")) as Record<string, string>;
    expect(Object.keys(descSource)).toHaveLength(48);
    expect(cardFaceShortDesc).toEqual(descSource);

    for (const card of listFaceCards()) {
      const text = card.shortDesc;
      const max =
        card.group === "status" ? CARD_FACE_STATUS_SHORT_DESC_MAX : CARD_FACE_SHORT_DESC_MAX;
      expect(text.length).toBeGreaterThan(0);
      expect(text.includes("\n") || text.includes("\r")).toBe(false);
      expect(text.length).toBeLessThanOrEqual(max);
      expect(descSource[card.cardId]).toBe(text);
    }
  });

  it("locks card-face visual constants", () => {
    expect(CARD_FACE_VISUAL_LOCKS.faceFill).toBe("#F7F4EB");
    expect(CARD_FACE_VISUAL_LOCKS.title).toBe("#14161F");
    expect(CARD_FACE_VISUAL_LOCKS.shortDesc).toEqual({
      color: "#14161F",
      opacity: 0.72,
      rgba: "rgba(20,22,31,0.72)",
      approxHex: "#5A5C64",
    });
    expect(CARD_FACE_VISUAL_LOCKS.id).toBe("#5E6472");
    expect(CARD_FACE_VISUAL_LOCKS.back).toEqual({
      base: "#131826",
      sheen: "#C8FF00",
    });
    expect(CARD_FACE_VISUAL_LOCKS.rarityGems.N).toEqual({ fill: "#9AA0AE" });
    expect(CARD_FACE_VISUAL_LOCKS.rarityGems.R).toEqual({
      fill: "transparent",
      stroke: "#FFFFFF",
      strokeWidthPx: 2,
    });
    expect(CARD_FACE_VISUAL_LOCKS.rarityGems.E).toEqual({ fill: "#FF6B00" });
    expect(CARD_FACE_VISUAL_LOCKS.actionYellow).toEqual({
      hex: "#C8FF00",
      usage: "selection-stroke-only",
      bannedOnFaceArt: true,
    });
    expect(CARD_FACE_VISUAL_LOCKS.metallicGold).toEqual({
      colors: ["#C4A35A", "#E8D5A3"],
      countOnFaces: 0,
    });
  });

  it("finds every referenced PNG on disk and the inventory JSON", () => {
    expect(existsSync(join(handoffDir, "HANDOFF.md"))).toBe(true);
    expect(existsSync(inventoryPath)).toBe(true);
    expect(readFileSync(join(handoffDir, "card-faces.json"), "utf8")).toBe(
      readFileSync(inventoryPath, "utf8"),
    );
    for (const name of CARD_FACE_REFERENCE_PNGS) {
      expect(existsSync(join(referenceDir, name))).toBe(true);
    }
    expect(CARD_FACE_REFERENCE_PNGS).toHaveLength(11);
  });
});
