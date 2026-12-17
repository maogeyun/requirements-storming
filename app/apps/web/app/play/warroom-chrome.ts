import { getActionCard, getCardFace, getEventCard, getOkrCard, getRequirementCard } from "@rs/game-data";
import type { Rarity } from "@rs/shared";

export const WARROOM_SHELLS = [
  "skill",
  "boost",
  "collab",
  "interact",
  "event",
  "okr",
  "req",
  "status-bug",
  "status-debt",
  "back",
] as const;

export type WarRoomShell = (typeof WARROOM_SHELLS)[number];

export const WARROOM_SHELL_HEADER: Record<WarRoomShell, string> = {
  skill: "#2E6BFF",
  boost: "#FF6B00",
  collab: "#00C2A8",
  interact: "#FF3B30",
  event: "#FF3B30",
  okr: "#7B61FF",
  req: "#14161F",
  "status-bug": "#FF3B30",
  "status-debt": "#14161F",
  back: "#131826",
};

const ACTION_GEM_SHELLS: ReadonlySet<WarRoomShell> = new Set([
  "skill",
  "boost",
  "collab",
  "interact",
]);

export function isWarRoomShell(value: string): value is WarRoomShell {
  return (WARROOM_SHELLS as readonly string[]).includes(value);
}

/** Rarity gems exist only on action shells S/B/C (including interact C). E and O never show gems. */
export function showsRarityGem(shell: WarRoomShell): boolean {
  return ACTION_GEM_SHELLS.has(shell);
}

export function rarityGemKind(shell: WarRoomShell, rarity: Rarity | null): Rarity | null {
  if (!showsRarityGem(shell)) return null;
  return rarity;
}

export function shellForCardId(cardId: string): WarRoomShell {
  if (cardId === "CARD_BACK") return "back";
  if (cardId === "Bug") return "status-bug";
  if (cardId === "个人债" || cardId === "公共债" || cardId === "垫底") return "status-debt";
  if (cardId.startsWith("E-")) return "event";
  if (cardId.startsWith("O-")) return "okr";
  if (cardId.startsWith("R-")) return "req";
  const action = getActionCard(cardId);
  if (!action) return "skill";
  if (action.isInteraction || action.id === "C-12" || action.id === "C-13" || action.id === "C-14") {
    return "interact";
  }
  switch (action.category) {
    case "skill":
      return "skill";
    case "boost":
      return "boost";
    case "collab":
      return "collab";
    default: {
      const exhaustive: never = action.category;
      return exhaustive;
    }
  }
}

export function cardFaceName(cardId: string): string {
  const action = getActionCard(cardId);
  if (action) return action.name;
  const event = getEventCard(cardId);
  if (event) return event.name;
  const req = getRequirementCard(cardId);
  if (req) return req.name;
  const okr = getOkrCard(cardId);
  if (okr) return okr.name;
  if (cardId === "CARD_BACK") return "";
  return cardId;
}

export function cardFaceShortDesc(cardId: string): string {
  const face = getCardFace(cardId);
  if (!face || face.shortDesc == null) return "";
  return face.shortDesc;
}

/** Event trigger marks from the locked card-face inventory. */
export const EVENT_KEY_MARKS: Readonly<Record<string, string>> = {
  "E-01": "—",
  "E-02": "▲",
  "E-03": "||",
  "E-04": "—",
  "E-05": "1R",
  "E-06": "—",
  "E-07": "—",
  "E-08": "1R",
  "E-09": "—",
};

/** Phase 1 leftover P2: R-01 milestone numbers drop 4px for vertical centering. */
export const REQ_PROGRESS_NUMBER_SHIFT_PX = 4;

export function cardFaceKeyNumber(cardId: string): string {
  const action = getActionCard(cardId);
  if (action) return `${action.workHours}h`;
  const req = getRequirementCard(cardId);
  if (req) return "★".repeat(req.difficulty);
  const okr = getOkrCard(cardId);
  if (okr) return `+${okr.reward}`;
  if (cardId in EVENT_KEY_MARKS) return EVENT_KEY_MARKS[cardId] ?? "";
  return "";
}

export function cardFaceRarity(cardId: string): Rarity | null {
  return getActionCard(cardId)?.rarity ?? null;
}

export function fanAngleDeg(index: number, count: number): number {
  if (count <= 1) return 0;
  const t = index / (count - 1);
  return -5.5 + t * 11;
}

/** Requirement milestone track fill. 0 progress must stay 0%, never a full lime bar. */
export function reqProgressFillPercent(progress: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.max(0, (progress / target) * 100));
}

export const WARROOM_CARD_ICON_IDS = [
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
  "E-01",
  "E-02",
  "E-03",
  "E-04",
  "E-05",
  "E-06",
  "E-07",
  "E-08",
  "E-09",
  "R-01",
  "R-02",
  "R-03",
  "R-04",
  "R-05",
  "R-06",
  "O-01",
  "O-02",
  "O-03",
  "O-04",
  "O-05",
  "O-06",
  "ST-1",
  "ST-2",
  "ST-3",
  "ST-4",
] as const;

export const WARROOM_ACTION_IDS = WARROOM_CARD_ICON_IDS.slice(0, 23);
export const WARROOM_EVENT_IDS = [
  "E-01",
  "E-02",
  "E-03",
  "E-04",
  "E-05",
  "E-06",
  "E-07",
  "E-08",
  "E-09",
] as const;
export const WARROOM_OKR_IDS = ["O-01", "O-02", "O-03", "O-04", "O-05", "O-06"] as const;
export const WARROOM_REQ_IDS = ["R-01", "R-02", "R-03", "R-04", "R-05", "R-06"] as const;
export const WARROOM_STATUS_IDS = ["Bug", "个人债", "公共债", "垫底"] as const;

/** Overlay / modal / dark-mark open: underlying selection stroke must be fully hidden. */
export function selectionStrokeOpacity(overlayOpen: boolean): 0 | 1 {
  return overlayOpen ? 0 : 1;
}

export type OverlayOpenFlags = {
  forced: boolean;
  sprintSwitch: boolean;
  settlement: boolean;
  tableDetail: boolean;
  perfBar: boolean;
  darkMarkReveal: boolean;
};

export function isSelectionOverlayOpen(flags: OverlayOpenFlags): boolean {
  return (
    flags.forced ||
    flags.sprintSwitch ||
    flags.settlement ||
    flags.tableDetail ||
    flags.perfBar ||
    flags.darkMarkReveal
  );
}
