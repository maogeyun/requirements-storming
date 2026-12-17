/**
 * Workplace card-face inventory v1.2 (48 faces + 1 back).
 * Short-desc mapping only. Rules copy stays on the four card tables' `effectText`.
 * Pixel /play UI is Hold; this module is data + visual locks, not a renderer.
 */
import cardFacesJson from "./data/card-faces.json" with { type: "json" };

export const CARD_FACE_VERSION = "1.2" as const;
export const CARD_BACK_ID = "CARD_BACK" as const;

export const CARD_FACE_STATUS_IDS = ["Bug", "个人债", "公共债", "垫底"] as const;
export type CardFaceStatusId = (typeof CARD_FACE_STATUS_IDS)[number];

export const CARD_FACE_GROUPS = [
  "action",
  "event",
  "requirement",
  "okr",
  "status",
  "back",
] as const;
export type CardFaceGroup = (typeof CARD_FACE_GROUPS)[number];

export type CardFacePortraitFrame = {
  width: 112;
  height: 140;
};

export type CardFaceRequirementFrame = {
  width: 280;
  height: 224;
  milestones: readonly [40, 100, 160, 200];
};

export type CardFaceStatusFrame = {
  width: 88;
  height: 88;
};

export const CARD_FACE_FRAMES = {
  portrait: { width: 112, height: 140 },
  requirement: {
    width: 280,
    height: 224,
    milestones: [40, 100, 160, 200],
  },
  status: { width: 88, height: 88 },
} as const satisfies {
  portrait: CardFacePortraitFrame;
  requirement: CardFaceRequirementFrame;
  status: CardFaceStatusFrame;
};

export const CARD_FACE_SHORT_DESC_MAX = 14;
export const CARD_FACE_STATUS_SHORT_DESC_MAX = 8;

export const CARD_FACE_VISUAL_LOCKS = {
  faceFill: "#F7F4EB",
  title: "#14161F",
  shortDesc: {
    color: "#14161F",
    opacity: 0.72,
    rgba: "rgba(20,22,31,0.72)",
    approxHex: "#5A5C64",
  },
  id: "#5E6472",
  back: {
    base: "#131826",
    sheen: "#C8FF00",
  },
  rarityGems: {
    N: { fill: "#9AA0AE" },
    R: { fill: "transparent", stroke: "#FFFFFF", strokeWidthPx: 2 },
    E: { fill: "#FF6B00" },
  },
  actionYellow: {
    hex: "#C8FF00",
    usage: "selection-stroke-only",
    bannedOnFaceArt: true,
  },
  metallicGold: {
    colors: ["#C4A35A", "#E8D5A3"],
    countOnFaces: 0,
  },
} as const;

/** Reference boards landed with the handoff. Paths are relative to the handoff `reference/` dir. */
export const CARD_FACE_REFERENCE_PNGS = [
  "page-overview-91-1041.png",
  "cover-94-794.png",
  "masters-92-2.png",
  "A-action-93-23.png",
  "B-event-93-406.png",
  "C-demand-93-705.png",
  "D-okr-93-547.png",
  "E-status-93-651.png",
  "F-back-93-858.png",
  "G-selection-94-556.png",
  "closeup-desc-samples-3x.png",
] as const;

export type CardFaceReferencePng = (typeof CARD_FACE_REFERENCE_PNGS)[number];

type CardFaceBase = {
  cardId: string;
  shortDesc: string | null;
};

export type ActionCardFace = CardFaceBase & {
  group: "action";
  frame: CardFacePortraitFrame;
  shortDesc: string;
};

export type EventCardFace = CardFaceBase & {
  group: "event";
  frame: CardFacePortraitFrame;
  shortDesc: string;
};

export type RequirementCardFace = CardFaceBase & {
  group: "requirement";
  frame: CardFaceRequirementFrame;
  shortDesc: string;
};

export type OkrCardFace = CardFaceBase & {
  group: "okr";
  frame: CardFacePortraitFrame;
  shortDesc: string;
};

export type StatusCardFace = CardFaceBase & {
  group: "status";
  frame: CardFaceStatusFrame;
  shortDesc: string;
};

export type BackCardFace = CardFaceBase & {
  cardId: typeof CARD_BACK_ID;
  group: "back";
  frame: CardFacePortraitFrame;
  shortDesc: null;
};

export type CardFace =
  | ActionCardFace
  | EventCardFace
  | RequirementCardFace
  | OkrCardFace
  | StatusCardFace
  | BackCardFace;

export type DeckCardFace =
  | ActionCardFace
  | EventCardFace
  | RequirementCardFace
  | OkrCardFace;

type RawCardFace = {
  cardId: string;
  group: string;
  frame: {
    width: number;
    height: number;
    milestones?: number[];
  };
  shortDesc: string | null;
};

type RawCardFaceFile = {
  version: string;
  formula: string;
  cards: RawCardFace[];
};

function isCardFaceGroup(value: string): value is CardFaceGroup {
  return (CARD_FACE_GROUPS as readonly string[]).includes(value);
}

function isStatusId(value: string): value is CardFaceStatusId {
  return (CARD_FACE_STATUS_IDS as readonly string[]).includes(value);
}

function assertPortrait(cardId: string, frame: RawCardFace["frame"]): CardFacePortraitFrame {
  if (frame.width !== 112 || frame.height !== 140 || frame.milestones !== undefined) {
    throw new Error(`Card face ${cardId} must use portrait frame 112×140`);
  }
  return CARD_FACE_FRAMES.portrait;
}

function assertRequirementFrame(
  cardId: string,
  frame: RawCardFace["frame"],
): CardFaceRequirementFrame {
  const milestones = frame.milestones;
  if (
    frame.width !== 280 ||
    frame.height !== 224 ||
    !milestones ||
    milestones.length !== 4 ||
    milestones[0] !== 40 ||
    milestones[1] !== 100 ||
    milestones[2] !== 160 ||
    milestones[3] !== 200
  ) {
    throw new Error(`Requirement face ${cardId} must use landscape 280×224 with milestones 40/100/160/200`);
  }
  return CARD_FACE_FRAMES.requirement;
}

function assertStatusFrame(cardId: string, frame: RawCardFace["frame"]): CardFaceStatusFrame {
  if (frame.width !== 88 || frame.height !== 88 || frame.milestones !== undefined) {
    throw new Error(`Status face ${cardId} must use 88×88`);
  }
  return CARD_FACE_FRAMES.status;
}

function requireShortDesc(card: RawCardFace, maxChars: number): string {
  const text = card.shortDesc;
  if (typeof text !== "string" || text.length === 0) {
    throw new Error(`Card face ${card.cardId} is missing shortDesc`);
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error(`Card face ${card.cardId} shortDesc must be a single line`);
  }
  if (text.length > maxChars) {
    throw new Error(`Card face ${card.cardId} shortDesc exceeds ${maxChars} chars`);
  }
  return text;
}

function parseCardFace(raw: RawCardFace): CardFace {
  if (!isCardFaceGroup(raw.group)) {
    throw new Error(`Card face ${raw.cardId} has unknown group ${raw.group}`);
  }
  switch (raw.group) {
    case "action":
      return {
        cardId: raw.cardId,
        group: "action",
        frame: assertPortrait(raw.cardId, raw.frame),
        shortDesc: requireShortDesc(raw, CARD_FACE_SHORT_DESC_MAX),
      };
    case "event":
      return {
        cardId: raw.cardId,
        group: "event",
        frame: assertPortrait(raw.cardId, raw.frame),
        shortDesc: requireShortDesc(raw, CARD_FACE_SHORT_DESC_MAX),
      };
    case "requirement":
      return {
        cardId: raw.cardId,
        group: "requirement",
        frame: assertRequirementFrame(raw.cardId, raw.frame),
        shortDesc: requireShortDesc(raw, CARD_FACE_SHORT_DESC_MAX),
      };
    case "okr":
      return {
        cardId: raw.cardId,
        group: "okr",
        frame: assertPortrait(raw.cardId, raw.frame),
        shortDesc: requireShortDesc(raw, CARD_FACE_SHORT_DESC_MAX),
      };
    case "status":
      if (!isStatusId(raw.cardId)) {
        throw new Error(`Unknown status face ${raw.cardId}`);
      }
      return {
        cardId: raw.cardId,
        group: "status",
        frame: assertStatusFrame(raw.cardId, raw.frame),
        shortDesc: requireShortDesc(raw, CARD_FACE_STATUS_SHORT_DESC_MAX),
      };
    case "back":
      if (raw.cardId !== CARD_BACK_ID) {
        throw new Error(`Back face id must be ${CARD_BACK_ID}, got ${raw.cardId}`);
      }
      if (raw.shortDesc !== null) {
        throw new Error("CARD_BACK has no shortDesc");
      }
      return {
        cardId: CARD_BACK_ID,
        group: "back",
        frame: assertPortrait(raw.cardId, raw.frame),
        shortDesc: null,
      };
    default: {
      const exhaustive: never = raw.group;
      throw new Error(`Unhandled card face group: ${String(exhaustive)}`);
    }
  }
}

const rawFile = cardFacesJson as RawCardFaceFile;

if (rawFile.version !== CARD_FACE_VERSION) {
  throw new Error(`Card face inventory version must be ${CARD_FACE_VERSION}`);
}

export const cardFaces: readonly CardFace[] = rawFile.cards.map(parseCardFace);

const cardFaceMap = new Map(cardFaces.map((card) => [card.cardId, card]));

export function getCardFace(cardId: string): CardFace | undefined {
  return cardFaceMap.get(cardId);
}

export function listDeckCardFaces(): DeckCardFace[] {
  return cardFaces.filter((card): card is DeckCardFace => {
    return (
      card.group === "action" ||
      card.group === "event" ||
      card.group === "requirement" ||
      card.group === "okr"
    );
  });
}

export function listFaceCards(): Exclude<CardFace, BackCardFace>[] {
  return cardFaces.filter((card): card is Exclude<CardFace, BackCardFace> => card.group !== "back");
}

/** One-line shortDesc map for the 48 face cards. CARD_BACK is omitted. */
export const cardFaceShortDesc: Readonly<Record<string, string>> = Object.fromEntries(
  listFaceCards().map((card) => [card.cardId, card.shortDesc]),
);
