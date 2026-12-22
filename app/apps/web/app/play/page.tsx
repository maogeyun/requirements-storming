"use client";

import {
  getEventCard,
  getOkrCard,
  getRequirementCard,
} from "@rs/game-data";
import {
  applyAction,
  createGame,
  forceCatchUpProgressAttempt,
  forceFlipEvent,
  getCurrentPlayerId,
  listBotActorSeats,
  listLegalActions,
  pickHeuristicLegalAction,
  setupC12Demo,
  setupC13StealDemo,
  setupC14CounterDemo,
  setupMultiCrossDemo,
  setupOkrRevealDemo,
  setupSprintAdvanceDemo,
} from "@rs/rules-engine";
import type {
  GameState,
  LegalAction,
  MilestoneId,
  OkrEvaluation,
  TurnPhase,
} from "@rs/shared";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CoachTip } from "../coach-tip";
import { SteamShellChrome } from "../steam-shell-chrome";
import {
  STEP3_LINE,
  STEP3_PRIMARY,
  STEP3_SKIP,
  allowSoftTipsNow,
  completeOnboardingConfirm,
  playConfirmGuideNow,
  skipOnboarding,
  coachContextFromLocalTable,
} from "../../lib/onboarding";
import {
  barActionLabel,
  compactVariantLabel,
  enabledPlayActions,
  illegalReasonForCard,
  isCornerPinAction,
  isPhaseRailAction,
  playActionsForCard,
  playVariantKey,
  type TableDetailKind,
} from "./card-ui";
import {
  canTimerDismissInfoTip,
  detectForcedWindow,
  detectSettlement,
  settlementKeyFor,
  settlementNeedsAction,
  shouldAutoDismissSettlement,
  sprintSwitchInfoOpen,
  sprintSwitchKey,
  tipFromForcedTransition,
  tipFromSettlementTransition,
  type ForcedWindowKind,
  type InfoTip,
  type SettlementKind,
} from "./overlay-policy";
import {
  WarRoomHoursCounter,
  WarRoomPortraitCard,
  WarRoomRequirementCard,
  WarRoomStatusChip,
} from "./warroom-cards";
import {
  fanAngleDeg,
  isSelectionOverlayOpen,
  selectionStrokeOpacity,
} from "./warroom-chrome";

const PHASE_LABEL: Record<TurnPhase, string> = {
  draw: "抽卡",
  plan: "规划",
  execute: "执行",
  end: "收尾",
};

const RULES_VERSION = "v1.2";

type Screen = "setup" | "play";

/** 本地多人 = 座位轮流操作；人机 = 本座真人 + 其余 Bot */
type PlayMode = "local" | "vs_bot";

type PerfRankRow = {
  rank: number;
  playerId: string;
  displayName: string;
  performance: number;
};

function seatLabel(state: GameState, playerId: string | null | undefined): string {
  if (!playerId) return "—";
  return state.players.find((p) => p.id === playerId)?.displayName ?? "—";
}

/** Public mid-game / endgame ranking by total performance (ties share dense rank). */
function rankByPerformance(state: GameState): PerfRankRow[] {
  const sorted = [...state.players].sort((a, b) => b.performance - a.performance);
  const rows: PerfRankRow[] = [];
  let lastPerf: number | null = null;
  let lastRank = 0;
  sorted.forEach((p, index) => {
    const rank =
      lastPerf !== null && p.performance === lastPerf ? lastRank : index + 1;
    lastRank = rank;
    lastPerf = p.performance;
    rows.push({
      rank,
      playerId: p.id,
      displayName: p.displayName,
      performance: p.performance,
    });
  });
  return rows;
}

function localRankPerspective(
  state: GameState,
  localSeatId: string,
  ranks: PerfRankRow[],
): string {
  if (state.winnerId === localSeatId) return "你赢了";
  const row = ranks.find((r) => r.playerId === localSeatId);
  if (!row) return "";
  return `你第 ${row.rank}`;
}

/** Visible UI: milestone display name only — never leak internal ids (M1/M2/…). */
function milestoneName(
  state: GameState,
  milestoneId: MilestoneId | null | undefined,
): string {
  if (!milestoneId) return "—";
  return state.milestones.find((m) => m.id === milestoneId)?.name ?? "—";
}

function lastingEventCopy(state: GameState): string {
  const flags = state.activeEventFlags;
  const parts: string[] = [];
  if (flags.doubleFirstMilestoneThisRound) {
    parts.push(
      flags.firstMilestoneDoubled ? "首次突破翻倍已触发" : "本轮首次突破绩效翻倍",
    );
  }
  if (flags.skipExecutePlayerId) {
    parts.push(`${seatLabel(state, flags.skipExecutePlayerId)} 跳过执行`);
  }
  if (flags.firefightingPlayerId) {
    parts.push(`${seatLabel(state, flags.firefightingPlayerId)} 救火 −16 工时`);
  }
  if (flags.sideTrackRemaining > 0) {
    parts.push(`临时轨道剩余 ${flags.sideTrackRemaining}`);
  }
  return parts.length > 0 ? parts.join(" · ") : "无持续效果";
}

function eventBarCopy(state: GameState): string {
  if (!state.eventFlippedThisRound || !state.currentEventId) {
    return "本轮未翻 / 无事件";
  }
  const eventDef = getEventCard(state.currentEventId);
  if (!eventDef) {
    return "本轮未翻 / 无事件";
  }
  return `${eventDef.name} · ${lastingEventCopy(state)}`;
}

function requirementCopy(state: GameState): string {
  if (!state.requirementId) return "本 Sprint 未抽需求";
  const def = getRequirementCard(state.requirementId);
  return def?.name ?? "本 Sprint 未抽需求";
}

/** 人机模式下：真人是否必须亲自处理当前强制窗 */
function humanMustHandleForced(
  state: GameState,
  humanSeat: string,
  forced: ForcedWindowKind,
): boolean {
  if (!forced) return false;
  if (forced === "c14") {
    return (
      state.pendingInteraction?.type === "C14" &&
      state.pendingInteraction.targetId === humanSeat
    );
  }
  if (forced === "catch_up_dark_bid") {
    const pending = state.pendingDarkBid;
    if (!pending || pending.resolved) return false;
    return !(humanSeat in pending.bids);
  }
  return false;
}

function turnHudCopy(opts: {
  vsBot: boolean;
  isHumanTurn: boolean;
  currentPlayerId: string | null;
  state: GameState;
  botAuto: boolean;
}): string {
  const { vsBot, isHumanTurn, currentPlayerId, state, botAuto } = opts;
  if (!vsBot) {
    return `该谁 · ${seatLabel(state, currentPlayerId)}`;
  }
  if (isHumanTurn) return "该你";
  const seat = state.players.find((p) => p.id === currentPlayerId);
  const role = seat?.displayName ?? "—";
  const base = `Bot · ${role}`;
  return botAuto ? `${base} · 自动中…` : base;
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    players: state.players.map((p) => ({
      ...p,
      hand: [...p.hand],
      seasonPlayedCollab: [...p.seasonPlayedCollab],
      gameLimitUsed: { ...p.gameLimitUsed },
    })),
    playerOrder: [...state.playerOrder],
    crossedMilestones: [...state.crossedMilestones],
    darkBidUsed: { ...state.darkBidUsed },
    pendingDarkBid: state.pendingDarkBid
      ? { ...state.pendingDarkBid, bids: { ...state.pendingDarkBid.bids } }
      : null,
    pendingProgressSettlement: state.pendingProgressSettlement
      ? { ...state.pendingProgressSettlement }
      : null,
    pendingPerformanceSettlement: state.pendingPerformanceSettlement
      ? {
          ...state.pendingPerformanceSettlement,
          collaboratorIds: [...state.pendingPerformanceSettlement.collaboratorIds],
        }
      : null,
    pendingPerformanceSettlementQueue: state.pendingPerformanceSettlementQueue.map((item) => ({
      ...item,
      collaboratorIds: [...item.collaboratorIds],
    })),
    actionDeck: [...state.actionDeck],
    actionDiscard: [...state.actionDiscard],
    eventDeck: [...state.eventDeck],
    eventDiscard: [...state.eventDiscard],
    activeEventFlags: { ...state.activeEventFlags },
    roundContributors: new Set(state.roundContributors),
    pendingInteraction: state.pendingInteraction
      ? state.pendingInteraction.type === "C13_WINDOW"
        ? {
            ...state.pendingInteraction,
            collaboratorIds: [...state.pendingInteraction.collaboratorIds],
            passedIds: [...state.pendingInteraction.passedIds],
          }
        : {
            ...state.pendingInteraction,
            deferredSettlement: state.pendingInteraction.deferredSettlement
              ? {
                  ...state.pendingInteraction.deferredSettlement,
                  collaboratorIds: [
                    ...state.pendingInteraction.deferredSettlement.collaboratorIds,
                  ],
                }
              : undefined,
          }
      : null,
    usedRequirementIds: [...state.usedRequirementIds],
    sprintSwitchInfo: state.sprintSwitchInfo
      ? {
          ...state.sprintSwitchInfo,
          cleared: [...state.sprintSwitchInfo.cleared],
          carried: [...state.sprintSwitchInfo.carried],
        }
      : null,
    milestones: state.milestones.map((m) => ({ ...m })),
    config: {
      ...state.config,
      modules: { ...state.config.modules },
    },
    constants: state.constants,
    okrSettlements: state.okrSettlements
      ? state.okrSettlements.map((row) => ({ ...row }))
      : null,
  };
}

function mvpName(state: GameState): string {
  if (state.winnerId) return seatLabel(state, state.winnerId);
  let best = state.players[0];
  if (!best) return "—";
  for (const p of state.players) {
    if (p.performance > best.performance) best = p;
  }
  return best.displayName;
}

export default function PlayShellPage() {
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>("setup");
  const [lobbyGuide, setLobbyGuide] = useState(false);
  const [allowSoftTips, setAllowSoftTips] = useState(false);
  const [playMode, setPlayMode] = useState<PlayMode>("local");
  const [playerCount, setPlayerCount] = useState(4);
  const [state, setState] = useState<GameState | null>(null);
  const [activeSeat, setActiveSeat] = useState("p1");
  const [humanSeat, setHumanSeat] = useState("p1");
  const [log, setLog] = useState<string[]>([]);
  const [bidAmount, setBidAmount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sprintSwitchAckedKey, setSprintSwitchAckedKey] = useState<string | null>(null);
  const [settlementDismissedKey, setSettlementDismissedKey] = useState<string | null>(null);
  const [infoTip, setInfoTip] = useState<InfoTip | null>(null);
  const [commitGen, setCommitGen] = useState(0);
  const [botFlash, setBotFlash] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedHandIndex, setSelectedHandIndex] = useState<number | null>(null);
  const [selectedVariantKey, setSelectedVariantKey] = useState<string | null>(null);
  const [illegalHint, setIllegalHint] = useState<string | null>(null);
  const [tableDetail, setTableDetail] = useState<TableDetailKind>(null);
  const [perfBarOpen, setPerfBarOpen] = useState(false);
  const phaseBarRef = useRef<HTMLDivElement | null>(null);
  const forcedWindowRef = useRef<HTMLElement | null>(null);
  const confirmPlayRef = useRef<HTMLButtonElement | null>(null);
  const handFanRef = useRef<HTMLUListElement | null>(null);
  const settlementLayerRef = useRef<HTMLDivElement | null>(null);
  const botBusyRef = useRef(false);
  const illegalPressTimer = useRef<number | null>(null);
  const playNodeKeyRef = useRef<number | null>(null);
  const prevForcedRef = useRef<ForcedWindowKind | undefined>(undefined);
  const prevSprintSwitchKeyRef = useRef<string | null>(null);
  const prevSettlementKeyRef = useRef<string | null>(null);
  const prevSettlementKindRef = useRef<SettlementKind | undefined>(undefined);
  const infoTipRef = useRef<InfoTip | null>(null);
  const infoTipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const vs = params.get("mode") === "vs_bot";
    if (vs) setPlayMode("vs_bot");
    setLobbyGuide(vs && playConfirmGuideNow());
    setAllowSoftTips(allowSoftTipsNow());
  }, []);

  const vsBot = playMode === "vs_bot";
  const currentPlayerId = state ? getCurrentPlayerId(state) : null;
  const botSeatIds = useMemo(() => {
    if (!state || !vsBot) return [] as string[];
    return state.playerOrder.filter((id) => id !== humanSeat);
  }, [state, vsBot, humanSeat]);

  const legal = useMemo(
    () => (state ? listLegalActions(state, activeSeat) : []),
    [state, activeSeat],
  );

  const cornerPinActions = useMemo(
    () => legal.filter((item) => isCornerPinAction(item.action)),
    [legal],
  );

  const phaseRailActions = useMemo(
    () => legal.filter((item) => isPhaseRailAction(item.action)),
    [legal],
  );

  const selectedPlayOptions = useMemo(() => {
    if (!selectedCardId) return [] as LegalAction[];
    return enabledPlayActions(legal, selectedCardId);
  }, [legal, selectedCardId]);

  const selectedPlayAction = useMemo(() => {
    if (selectedPlayOptions.length === 0) return null;
    if (selectedPlayOptions.length === 1) return selectedPlayOptions[0]!;
    if (!selectedVariantKey) return null;
    return (
      selectedPlayOptions.find(
        (item) =>
          item.action.type === "PLAY_CARD" &&
          playVariantKey(item.action) === selectedVariantKey,
      ) ?? null
    );
  }, [selectedPlayOptions, selectedVariantKey]);

  function clearCardSelection() {
    setSelectedCardId(null);
    setSelectedHandIndex(null);
    setSelectedVariantKey(null);
    setIllegalHint(null);
  }

  const forced = state ? detectForcedWindow(state) : null;
  const sprintSwitchOpen = state
    ? sprintSwitchInfoOpen(state, sprintSwitchAckedKey)
    : false;
  const settlementKind = state ? detectSettlement(state) : null;
  const settlementKey = state ? settlementKeyFor(state, settlementKind) : null;
  const settlementOpen =
    Boolean(settlementKind && settlementKey && settlementKey !== settlementDismissedKey);
  const crossLineForced = Boolean(
    state && settlementOpen && settlementNeedsAction(state, settlementKind),
  );

  const humanForced =
    state && vsBot
      ? humanMustHandleForced(state, humanSeat, forced)
      : forced !== null;
  const showForcedUi = vsBot ? humanForced : forced !== null;
  const botActors =
    state && vsBot ? listBotActorSeats(state, botSeatIds) : [];
  const botActing = vsBot && botActors.length > 0;
  const isHumanTurn = currentPlayerId === humanSeat;
  const opsBlocked = showForcedUi || crossLineForced;
  const actionBarLocked = Boolean(vsBot && !isHumanTurn && !humanForced && botActing);
  const endgameRitual =
    settlementOpen &&
    (settlementKind === "okr_reveal" || settlementKind === "season_end");
  const guideSeatId = state ? (vsBot ? humanSeat : activeSeat) : null;
  const okrVisible = Boolean(
    guideSeatId && state?.players.some((player) => player.id === guideSeatId && player.okrId),
  );
  const coachCtx = useMemo(
    () =>
      coachContextFromLocalTable({
        allowSoft: allowSoftTips,
        gameOver: Boolean(state?.gameOver),
        endgameRitual,
        vsBot,
        humanTurn: isHumanTurn,
        actionLocked: actionBarLocked,
        showForced: showForcedUi,
        forced,
        sprintSwitch: sprintSwitchOpen,
        okrVisible,
      }),
    [
      allowSoftTips,
      state,
      endgameRitual,
      vsBot,
      isHumanTurn,
      actionBarLocked,
      showForcedUi,
      forced,
      sprintSwitchOpen,
      okrVisible,
    ],
  );

  function pushLog(lines: string[]) {
    if (lines.length === 0) return;
    setLog((prev) => [...lines, ...prev].slice(0, 40));
  }

  function focusAfterOverlayClose() {
    window.requestAnimationFrame(() => {
      const forcedEl = forcedWindowRef.current ?? settlementLayerRef.current;
      if (forcedEl) {
        forcedEl.focus({ preventScroll: true });
        return;
      }
      const confirm = confirmPlayRef.current;
      if (confirm && !confirm.disabled) {
        confirm.focus({ preventScroll: true });
        return;
      }
      handFanRef.current?.focus({ preventScroll: true });
    });
  }

  function clearInfoTip() {
    setInfoTip(null);
    if (infoTipTimerRef.current != null) {
      window.clearTimeout(infoTipTimerRef.current);
      infoTipTimerRef.current = null;
    }
  }

  function closeSettlement() {
    if (settlementKey) setSettlementDismissedKey(settlementKey);
    focusAfterOverlayClose();
  }

  function openPerfBar(event?: MouseEvent) {
    event?.stopPropagation();
    setPerfBarOpen(true);
  }

  function closePerfBar() {
    setPerfBarOpen(false);
  }

  function ackSprintSwitch() {
    if (!state?.sprintSwitchInfo) return;
    setSprintSwitchAckedKey(sprintSwitchKey(state));
    focusAfterOverlayClose();
  }

  function flashBotAuto(seatId: string, kind: string) {
    const seatNo = state ? state.playerOrder.indexOf(seatId) + 1 : 0;
    setBotFlash(`座位 ${seatNo} 已自动提交（${kind}）`);
    window.setTimeout(() => setBotFlash(null), 900);
  }

  function skipLobbyGuide() {
    skipOnboarding();
    setLobbyGuide(false);
    setAllowSoftTips(allowSoftTipsNow());
    router.replace("/");
  }

  function startGame() {
    if (lobbyGuide && playMode === "vs_bot") {
      completeOnboardingConfirm();
      setLobbyGuide(false);
      setAllowSoftTips(true);
    }
    const names =
      playMode === "vs_bot"
        ? Array.from({ length: playerCount }, (_, i) =>
            i === 0 ? "本座" : `Bot ${i + 1}`,
          )
        : Array.from({ length: playerCount }, (_, i) => `玩家${i + 1}`);
    const game = createGame({
      playerNames: names,
      config: {
        requirementId: "R-01",
        modules: {
          darkBid: true,
          interactionCards: true,
          hiddenOkr: true,
          continuousSprint: true,
        },
      },
      seed: Date.now() % 1_000_000,
    });
    const firstSeat = game.playerOrder[0]!;
    setState(game);
    setHumanSeat(firstSeat);
    setActiveSeat(firstSeat);
    setScreen("play");
    setSprintSwitchAckedKey(null);
    setSettlementDismissedKey(null);
    setInfoTip(null);
    setCommitGen(0);
    playNodeKeyRef.current = null;
    prevForcedRef.current = undefined;
    prevSprintSwitchKeyRef.current = null;
    prevSettlementKeyRef.current = null;
    infoTipRef.current = null;
    setPerfBarOpen(false);
    setBotFlash(null);
    clearCardSelection();
    setTableDetail(null);
    setLog([
      `对局开始 · 规则 ${RULES_VERSION} · ${playerCount} 人 · ${
        playMode === "vs_bot" ? "人机" : "本地多人"
      } · 连续 Sprint×${game.config.sprintCount}`,
      playMode === "vs_bot"
        ? `本座 ${firstSeat}；其余座位 Bot 自动行动`
        : `座位：${game.players.map((p) => p.displayName).join("、")}`,
      `Sprint 1/${game.config.sprintCount} · 需求 ${requirementCopy(game)} · 目标进度 ${game.totalProgressTarget}`,
      "每人已暗抽 1 张 OKR（仅本座位可见）；绩效/OKR 跨 Sprint 结转",
    ]);
    setError(null);
  }

  function commit(next: GameState, events: string[] = []) {
    setCommitGen((g) => g + 1);
    setState(cloneState(next));
    pushLog(events);
    setError(null);
    const forcedNow = detectForcedWindow(next);
    const settlementNow = detectSettlement(next);
    const overlayNow =
      forcedNow !== null ||
      settlementNow !== null ||
      Boolean(next.sprintSwitchInfo);
    if (!overlayNow) clearCardSelection();
  }

  function runLegal(action: LegalAction) {
    if (!state || !action.enabled) {
      setError(action.reason ?? "动作不可用");
      return;
    }
    if (vsBot && botActing && action.action.type !== "SUBMIT_DARK_BID") {
      // Human may still bid while bots auto-bid; otherwise block proxy clicks
      const humanTurn = currentPlayerId === humanSeat;
      const humanC14 =
        state.pendingInteraction?.type === "C14" &&
        state.pendingInteraction.targetId === humanSeat;
      const humanC13 =
        state.pendingInteraction?.type === "C13_WINDOW" &&
        humanSeat !== state.pendingInteraction.breakerId &&
        !state.pendingInteraction.passedIds.includes(humanSeat);
      if (!humanTurn && !humanC14 && !humanC13 && !humanForced) {
        setError("Bot 回合自动中，无法代点");
        return;
      }
    }
    const draft = cloneState(state);
    let payload = action.action;
    if (payload.type === "SUBMIT_DARK_BID") {
      payload = { ...payload, amount: bidAmount };
    }
    const result = applyAction(draft, payload);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    commit(draft, result.events);
  }

  function confirmSelectedPlay() {
    if (!selectedPlayAction) {
      if (selectedCardId && selectedPlayOptions.length > 1 && !selectedVariantKey) {
        setIllegalHint("请选择目标后再确认打出");
        return;
      }
      setError("请先点选手牌中的可打出牌");
      return;
    }
    runLegal(selectedPlayAction);
  }

  function onHandCardActivate(cardId: string, index: number) {
    if (opsBlocked || actionBarLocked) return;
    const enabled = enabledPlayActions(legal, cardId);
    const turnAllowsPlay =
      state?.turnPhase === "execute" &&
      currentPlayerId === activeSeat &&
      Boolean(state.eventFlippedThisRound) &&
      !state.pendingInteraction &&
      !(state.pendingDarkBid && !state.pendingDarkBid.resolved);

    if (enabled.length === 0) {
      const reason = illegalReasonForCard(legal, cardId, turnAllowsPlay);
      setIllegalHint(`为何不可：${reason}`);
      setSelectedCardId(null);
      setSelectedHandIndex(null);
      setSelectedVariantKey(null);
      return;
    }

    setIllegalHint(null);
    if (selectedCardId === cardId && selectedHandIndex === index) {
      if (enabled.length === 1) {
        runLegal(enabled[0]!);
        return;
      }
      if (selectedPlayAction) {
        runLegal(selectedPlayAction);
        return;
      }
      setIllegalHint("请选择目标后再打出");
      return;
    }

    setSelectedCardId(cardId);
    setSelectedHandIndex(index);
    if (enabled.length === 1 && enabled[0]!.action.type === "PLAY_CARD") {
      setSelectedVariantKey(playVariantKey(enabled[0]!.action));
    } else {
      setSelectedVariantKey(null);
    }
  }

  function clearIllegalPressTimer() {
    if (illegalPressTimer.current != null) {
      window.clearTimeout(illegalPressTimer.current);
      illegalPressTimer.current = null;
    }
  }

  function runBotStep() {
    if (!state || !vsBot || state.gameOver || botBusyRef.current) return false;

    // Sprint 切换是信息层 — 人机下立刻确认，避免文案窗拖慢 Bot
    if (sprintSwitchOpen && state.sprintSwitchInfo) {
      botBusyRef.current = true;
      setSprintSwitchAckedKey(sprintSwitchKey(state));
      pushLog([`Bot 自动确认 Sprint 切换`]);
      flashBotAuto(humanSeat, "Sprint 切换");
      botBusyRef.current = false;
      return true;
    }

    const actors = listBotActorSeats(state, botSeatIds);
    if (actors.length === 0) return false;

    const seat = actors[0]!;
    const pick = pickHeuristicLegalAction(state, seat);
    if (!pick || !pick.enabled) return false;

    botBusyRef.current = true;
    const draft = cloneState(state);
    const result = applyAction(draft, pick.action);
    if (!result.ok) {
      setError(result.error);
      botBusyRef.current = false;
      return false;
    }

    const forcedKinds =
      pick.action.type === "SUBMIT_DARK_BID" ||
      pick.action.type === "DECLINE_C14" ||
      pick.action.type === "RESPOND_C14" ||
      pick.action.type === "PASS_C13" ||
      pick.action.type === "RESPOND_C13";
    if (forcedKinds) {
      const kind =
        pick.action.type === "SUBMIT_DARK_BID"
          ? "暗标"
          : pick.action.type === "DECLINE_C14" ||
              pick.action.type === "RESPOND_C14"
            ? "C-14"
            : "C-13";
      flashBotAuto(seat, kind);
    }

    commit(draft, [`Bot（${seatLabel(draft, seat)}）· ${pick.label}`, ...result.events]);
    botBusyRef.current = false;
    return true;
  }

  useEffect(() => {
    if (screen !== "play" || !state || !vsBot || state.gameOver) return;
    const needsSprint = sprintSwitchOpen && Boolean(state.sprintSwitchInfo);
    const actors = listBotActorSeats(state, botSeatIds);
    if (!needsSprint && actors.length === 0) return;

    const timer = window.setTimeout(() => {
      runBotStep();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [
    screen,
    vsBot,
    state,
    botSeatIds,
    sprintSwitchOpen,
    sprintSwitchAckedKey,
  ]);

  /** commit 推进 = 下一节点：关掉推进前已打开的信息层；新出现的层同帧不关 */
  useEffect(() => {
    if (screen !== "play" || !state) {
      playNodeKeyRef.current = null;
      prevForcedRef.current = undefined;
      prevSprintSwitchKeyRef.current = null;
      prevSettlementKeyRef.current = null;
      prevSettlementKindRef.current = undefined;
      return;
    }

    const prevGen = playNodeKeyRef.current;
    const nodeAdvanced = prevGen !== null && prevGen !== commitGen;
    playNodeKeyRef.current = commitGen;

    const nextForced = detectForcedWindow(state);
    const prevForced = prevForcedRef.current;
    prevForcedRef.current = nextForced;

    const nextSettlementKind = settlementKind;
    const prevSettlementKind = prevSettlementKindRef.current;
    prevSettlementKindRef.current = nextSettlementKind;

    const currentSprintKey = state.sprintSwitchInfo ? sprintSwitchKey(state) : null;
    const currentSettlementKey =
      settlementOpen && settlementKey ? settlementKey : null;

    let dismissedInfo = false;

    if (nodeAdvanced) {
      // Sprint 文案窗：仅当「同一条」在推进前已打开
      if (
        currentSprintKey &&
        prevSprintSwitchKeyRef.current === currentSprintKey &&
        sprintSwitchInfoOpen(state, sprintSwitchAckedKey)
      ) {
        setSprintSwitchAckedKey(currentSprintKey);
        dismissedInfo = true;
      }
      // 结算信息层：同一 key 在推进前已打开，且非终局/未完成强制
      if (
        currentSettlementKey &&
        prevSettlementKeyRef.current === currentSettlementKey &&
        shouldAutoDismissSettlement(state, settlementKind)
      ) {
        setSettlementDismissedKey(currentSettlementKey);
        dismissedInfo = true;
      }
      if (infoTipRef.current) {
        clearInfoTip();
        infoTipRef.current = null;
        dismissedInfo = true;
      }
    }

    prevSprintSwitchKeyRef.current = currentSprintKey;
    prevSettlementKeyRef.current = currentSettlementKey;

    const now = Date.now();
    // 强制窗刚结束 / season_end 候选板出现 → reveal tip（清旧 tip 之后挂上；下一 commit 立刻清）
    const nextTip =
      tipFromForcedTransition(prevForced, nextForced, now) ??
      tipFromSettlementTransition(prevSettlementKind, nextSettlementKind, now);
    if (nextTip) {
      infoTipRef.current = nextTip;
      setInfoTip(nextTip);
      if (infoTipTimerRef.current != null) {
        window.clearTimeout(infoTipTimerRef.current);
      }
      const delay = Math.max(0, nextTip.holdUntilMs - now);
      infoTipTimerRef.current = window.setTimeout(() => {
        setInfoTip((current) => {
          if (!current || !canTimerDismissInfoTip(current, Date.now())) {
            return current;
          }
          infoTipRef.current = null;
          return null;
        });
        infoTipTimerRef.current = null;
        focusAfterOverlayClose();
      }, delay);
      return;
    }

    if (dismissedInfo) {
      focusAfterOverlayClose();
    }
  }, [screen, state, commitGen]);

  useEffect(() => {
    infoTipRef.current = infoTip;
  }, [infoTip]);

  useEffect(() => {
    return () => {
      if (infoTipTimerRef.current != null) {
        window.clearTimeout(infoTipTimerRef.current);
      }
    };
  }, []);

  function runCatchUpDemo() {
    if (!state) return;
    const draft = cloneState(state);
    draft.currentPlayerIndex = 0;
    const first = seatLabel(draft, "p1");
    const result = forceCatchUpProgressAttempt(draft, "p1", 25);
    setActiveSeat("p1");
    commit(draft, [`演示：跨线补开 — 由 ${first} 推进进度`, ...result.events]);
  }

  function runFlipEventDemo() {
    if (!state) return;
    const draft = cloneState(state);
    draft.currentPlayerIndex = 0;
    const events = forceFlipEvent(draft, "E-04");
    setActiveSeat("p1");
    commit(draft, [`演示：翻事件 — ${seatLabel(draft, "p1")}`, ...events]);
  }

  function runC12Demo() {
    if (!state) return;
    const draft = cloneState(state);
    setupC12Demo(draft);
    setActiveSeat("p1");
    commit(draft, [
      `演示：甩锅 C-12 — ${seatLabel(draft, "p1")} → ${seatLabel(draft, "p2")}`,
      "有个人债/Bug；公共债按钮灰显「仅个人债/Bug」",
      "打出后会打开不可跳过的 C-14 窗",
    ]);
  }

  function runC13Demo() {
    if (!state) return;
    const draft = cloneState(state);
    const result = setupC13StealDemo(draft);
    const actor = draft.playerOrder[draft.playerOrder.length - 1]!;
    setActiveSeat(actor);
    setSettlementDismissedKey(null);
    commit(draft, [
      `演示：抢功 C-13 — 切换到 ${seatLabel(draft, actor)}`,
      ...result.events,
    ]);
  }

  function runC14Demo() {
    if (!state) return;
    const draft = cloneState(state);
    const events = setupC14CounterDemo(draft);
    setActiveSeat("p2");
    commit(draft, [
      `演示：反制 C-14 — 切换到被针对的 ${seatLabel(draft, "p2")}`,
      ...events,
    ]);
  }

  function runMultiCrossDemo() {
    if (!state) return;
    const draft = cloneState(state);
    const result = setupMultiCrossDemo(draft);
    setActiveSeat("p1");
    setSettlementDismissedKey(null);
    commit(draft, result.events);
  }

  function runOkrRevealDemo() {
    if (!state) return;
    const draft = cloneState(state);
    const events = setupOkrRevealDemo(draft);
    setSettlementDismissedKey(null);
    setPerfBarOpen(false);
    commit(draft, events);
  }

  function runSprintAdvanceDemo() {
    if (!state) return;
    const draft = cloneState(state);
    const events = setupSprintAdvanceDemo(draft);
    setSprintSwitchAckedKey(null);
    commit(draft, events);
  }

  if (screen === "setup") {
    return (
      <main className="shell">
        <SteamShellChrome />
        <header className="hero">
          <p className="eyebrow">Requirement Storm</p>
          <h1>需求风暴</h1>
          <p className="lede">
            连续 Sprint×2 · 事件 + 互动 + 隐藏 OKR ·{" "}
            {playMode === "vs_bot" ? "人机对本座" : "本地多座位"} · 规则 {RULES_VERSION}
          </p>
        </header>

        <section className="setup">
          <h2>开局确认</h2>
          <fieldset className="field mode-toggle">
            <legend>对局模式</legend>
            <label className={`mode-option ${playMode === "local" ? "active" : ""}`}>
              <input
                type="radio"
                name="play-mode"
                checked={playMode === "local"}
                onChange={() => setPlayMode("local")}
              />
              <span>本地多人</span>
            </label>
            <label className={`mode-option ${playMode === "vs_bot" ? "active" : ""}`}>
              <input
                type="radio"
                name="play-mode"
                checked={playMode === "vs_bot"}
                onChange={() => setPlayMode("vs_bot")}
              />
              <span>人机</span>
            </label>
          </fieldset>
          {playMode === "vs_bot" && (
            <p className="mode-hint">
              座位 1 = 本座（真人）；其余座位 = Bot（默认 {playerCount} 人时座位 2–
              {playerCount} 为 Bot）。人数变更时仍保持本座 1 + 其余 Bot。
            </p>
          )}
          <label className="field">
            <span>人数（座位）</span>
            <select
              value={playerCount}
              onChange={(e) => setPlayerCount(Number(e.target.value))}
            >
              {[2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} 人{n === 2 ? "（目标进度 100/Sprint）" : n === 4 ? "（默认）" : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="rules-box">
            <div>
              规则版本：<strong>{RULES_VERSION}</strong>
            </div>
            <div>
              模块：暗标 · 事件 · 互动 · 隐藏 OKR · <strong>连续 Sprint×2</strong>
            </div>
            <div>Sprint1 需求抽卡；达标后进度归零进入 Sprint2（禁重复需求）</div>
            <div className="muted">绩效 / OKR 计数结转；债与 Bug 重置；系列末定 MVP</div>
          </div>
          {lobbyGuide && playMode === "vs_bot" ? (
            <div className="guide-card guide-card-inline">
              <p className="guide-step">第 3 / 3 步</p>
              <p className="guide-line">{STEP3_LINE}</p>
            </div>
          ) : null}
          <div className="guide-actions">
            <button type="button" className="primary" onClick={startGame}>
              {lobbyGuide && playMode === "vs_bot" ? STEP3_PRIMARY : "开始"}
            </button>
            {lobbyGuide && playMode === "vs_bot" ? (
              <button type="button" className="ghost" onClick={skipLobbyGuide}>
                {STEP3_SKIP}
              </button>
            ) : null}
          </div>
        </section>
      </main>
    );
  }

  if (!state) return null;

  function renderForcedPortal(node: ReactNode) {
    if (typeof document === "undefined") return node;
    return createPortal(node, document.body);
  }

  const pending = state.pendingDarkBid;
  const interaction = state.pendingInteraction;
  const activePlayer = state.players.find((p) => p.id === activeSeat)!;
  const darkBidMax = state.config.darkBidMax ?? state.constants.darkBidMax;
  const reqDef = state.requirementId ? getRequirementCard(state.requirementId) : undefined;
  const eventDef =
    state.eventFlippedThisRound && state.currentEventId
      ? getEventCard(state.currentEventId)
      : undefined;
  /** 本座在下；其余座位对面上条 — 卡牌桌空间 */
  const localSeatId = vsBot ? humanSeat : activeSeat;
  const opponents = state.players.filter((p) => p.id !== localSeatId);
  const localPlayer = state.players.find((p) => p.id === localSeatId) ?? activePlayer;
  const selfOkr = localPlayer.okrId ? getOkrCard(localPlayer.okrId) : undefined;
  const selfOkrSettlement =
    state.okrRevealed && state.okrSettlements
      ? state.okrSettlements.find((r) => r.playerId === localSeatId)
      : undefined;
  const perfRanks = rankByPerformance(state);
  const localPerspective = localRankPerspective(state, localSeatId, perfRanks);
  const midBoardOpen =
    settlementOpen &&
    (settlementKind === "okr_reveal" || settlementKind === "season_end");
  const crossLineOpen = settlementOpen && settlementKind === "cross_line";
  const overlayOpen = isSelectionOverlayOpen({
    forced: showForcedUi || crossLineForced,
    sprintSwitch: sprintSwitchOpen,
    settlement: settlementOpen,
    tableDetail: tableDetail !== null,
    perfBar: perfBarOpen,
    darkMarkReveal: infoTip?.kind === "dark_bid_reveal",
  });
  const selectStrokeOpacity = selectionStrokeOpacity(overlayOpen);
  const hoursBudget = Math.max(
    localPlayer.workHoursBudget,
    localPlayer.workHoursRemaining,
    1,
  );
  const publicBugs = state.players.reduce((sum, p) => sum + p.personalBugs, 0);
  const overtimeAction = legal.find((item) => item.action.type === "USE_BASE_OVERTIME");
  const avatarTones = ["#2E6BFF", "#00C2A8", "#7B61FF", "#FF6B00"];

  return (
    <div className="play-steam-frame">
      <SteamShellChrome />
      <main
        className={`table-shell card-table war-table ${overlayOpen ? "overlay-open" : ""}`}
        style={{ ["--wr-select-opacity" as string]: String(selectStrokeOpacity) }}
        onClick={(e) => {
          const target = e.target as HTMLElement | null;
          if (!target) return;
          if (
            target.closest(
              ".hand-card, .war-hud, .war-opp, .war-banner, .forced-window, .settlement-layer, .target-row, .stage-card, .table-detail-layer, .log-drawer, .phase-bar, .hand-head, .perf-bar-overlay, .mid-ritual-board, .wr-cta, .phase-rail",
            )
          ) {
            return;
          }
          clearCardSelection();
        }}
      >
      {botFlash && (
        <div className="bot-flash" role="status" aria-live="polite">
          {botFlash}
        </div>
      )}
      {infoTip && infoTip.kind !== "dark_bid_reveal" && (
        <div
          className={`info-tip tip-${infoTip.kind}`}
          role="status"
          aria-live="polite"
        >
          {infoTip.text}
        </div>
      )}
      <CoachTip ctx={coachCtx} blocked={Boolean(infoTip) || overlayOpen} />

      <aside className="war-hud" aria-label="左侧战情 HUD">
        <div className="wr-sprint-sign">
          <div className="wr-hazard" aria-hidden />
          需求风暴 · Sprint {state.sprint}
        </div>
        <button
          type="button"
          className="wr-hud-btn play"
          onClick={() => {
            if (selectedCardId) confirmSelectedPlay();
            else handFanRef.current?.focus({ preventScroll: true });
          }}
        >
          出牌 / 策略
        </button>
        <button
          type="button"
          className="wr-hud-btn detail"
          onClick={() =>
            setTableDetail((prev) => (prev === "requirement" ? null : "requirement"))
          }
        >
          查看详情
        </button>
        <button
          type="button"
          className="wr-hud-btn overtime"
          disabled={!overtimeAction?.enabled || opsBlocked || actionBarLocked}
          title={overtimeAction?.reason}
          onClick={() => {
            if (overtimeAction) runLegal(overtimeAction);
          }}
        >
          加班冲刺
        </button>
        <WarRoomHoursCounter
          remaining={localPlayer.workHoursRemaining}
          budget={hoursBudget}
        />
        <p className="muted" style={{ margin: 0, fontSize: "0.72rem" }}>
          {PHASE_LABEL[state.turnPhase]} ·{" "}
          {turnHudCopy({
            vsBot,
            isHumanTurn,
            currentPlayerId,
            state,
            botAuto: botActing,
          })}
        </p>
        <button type="button" className="ghost" onClick={openPerfBar}>
          绩效 {localPlayer.performance}
        </button>
        {selfOkr ? (
          <p className="muted" style={{ margin: 0, fontSize: "0.72rem" }}>
            OKR · {selfOkrSettlement?.name ?? selfOkr.name}
          </p>
        ) : null}
        <div className="wr-hud-tools">
          <details className="phase-demo-fold">
            <summary>演示</summary>
            <div className="demo-row">
              <button type="button" className="demo" onClick={runFlipEventDemo}>
                翻事件
              </button>
              <button type="button" className="demo" onClick={runC12Demo}>
                甩锅 C-12
              </button>
              <button type="button" className="demo" onClick={runC13Demo}>
                抢功 C-13
              </button>
              <button type="button" className="demo" onClick={runC14Demo}>
                反制 C-14
              </button>
              <button type="button" className="demo" onClick={runCatchUpDemo}>
                跨线补开
              </button>
              <button type="button" className="demo" onClick={runMultiCrossDemo}>
                同次多跨线
              </button>
              <button type="button" className="demo" onClick={runOkrRevealDemo}>
                亮 OKR
              </button>
              <button type="button" className="demo" onClick={runSprintAdvanceDemo}>
                Sprint 切换
              </button>
            </div>
          </details>
          <button type="button" className="ghost" onClick={() => setScreen("setup")}>
            回开局
          </button>
        </div>
      </aside>

      <header className="war-opponents" aria-label="对手席位">
        {opponents.map((p, index) => {
          const isBot = vsBot && p.id !== humanSeat;
          const isTurn = p.id === currentPlayerId;
          const debtPressure = p.personalDebt > 0 || p.personalBugs > 0;
          const canSwitchSeat = !vsBot;
          return (
            <div
              key={p.id}
              className={`war-opp ${isTurn ? "turn" : ""}`}
              role={canSwitchSeat ? "button" : "group"}
              tabIndex={canSwitchSeat ? 0 : undefined}
              onClick={() => {
                if (canSwitchSeat) {
                  setActiveSeat(p.id);
                  clearCardSelection();
                }
              }}
              onKeyDown={(e) => {
                if (!canSwitchSeat) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveSeat(p.id);
                  clearCardSelection();
                }
              }}
            >
              <span
                className="war-avatar"
                style={{ background: avatarTones[index % avatarTones.length] }}
                aria-hidden
              />
              <span>
                <strong>
                  {p.displayName}
                  {isBot ? " · Bot" : ""}
                </strong>
                <span className="meta">
                  剩 {p.workHoursRemaining}h · 手牌 {p.hand.length}
                </span>
              </span>
              {debtPressure ? <span className="war-opp-badge" title={`债${p.personalDebt}/Bug${p.personalBugs}`} /> : null}
            </div>
          );
        })}
      </header>

      <section className="war-center" aria-label="中央需求战情板">
        <div className="war-board">
          <div className="war-board-row">
            <WarRoomStatusChip kind="bug" count={publicBugs} label="Bug" />
            <button
              type="button"
              className="stage-card req-face"
              aria-label="当前需求"
              onClick={() =>
                setTableDetail((prev) => (prev === "requirement" ? null : "requirement"))
              }
              style={{ padding: 0, border: 0, background: "transparent", boxShadow: "none" }}
            >
              {state.requirementId ? (
                <WarRoomRequirementCard
                  cardId={state.requirementId}
                  progress={state.progress}
                  target={state.totalProgressTarget}
                />
              ) : (
                <span>本 Sprint 未抽需求</span>
              )}
            </button>
            <WarRoomStatusChip
              kind="public-debt"
              count={state.publicDebt}
              label="公共债"
            />
          </div>
          <button
            type="button"
            className={`war-event-slot ${eventDef ? "filled" : "empty"}`}
            disabled={!eventDef}
            onClick={() => {
              if (!eventDef) return;
              setTableDetail((prev) => (prev === "event" ? null : "event"));
            }}
          >
            {eventDef
              ? `当前事件 ${eventDef.id} ${eventDef.name}`
              : eventBarCopy(state)}
          </button>
        </div>

        {tableDetail === "requirement" && (
          <div className="table-detail-layer" role="dialog" aria-label="需求详情">
            <button
              type="button"
              className="table-detail-card"
              onClick={() => setTableDetail(null)}
            >
              <strong>{reqDef?.name ?? "本 Sprint 未抽需求"}</strong>
              <span className="detail-cost">
                {reqDef ? `难度 ${reqDef.difficulty}` : "—"}
              </span>
              <p className="detail-effect">
                {reqDef?.mechanismText ?? "空槽：本 Sprint 尚未抽出需求牌。"}
              </p>
              <span className="detail-close-hint">再次点击关闭</span>
            </button>
          </div>
        )}

        {tableDetail === "event" && eventDef && (
          <div className="table-detail-layer" role="dialog" aria-label="事件详情">
            <button
              type="button"
              className="table-detail-card"
              onClick={() => setTableDetail(null)}
            >
              <strong>{eventDef.name}</strong>
              <span className="detail-cost">{eventDef.trigger}</span>
              <p className="detail-effect">{eventDef.effectText}</p>
              <span className="detail-close-hint">再次点击关闭</span>
            </button>
          </div>
        )}

        {perfBarOpen && !midBoardOpen && (
          <div
            className="perf-bar-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="绩效条"
            onClick={closePerfBar}
          >
            <div className="perf-bar-panel" onClick={(e) => e.stopPropagation()}>
              <header className="perf-bar-head">
                <h2>绩效条</h2>
                <p className="muted">公开总分 · 跨线/赛季即时更新</p>
              </header>
              <div className="perf-bar-table" role="table" aria-label="绩效排名">
                <div className="perf-bar-row head" role="row">
                  <span role="columnheader">名次</span>
                  <span role="columnheader">座位</span>
                  <span role="columnheader">总分</span>
                </div>
                {perfRanks.map((row) => (
                  <div
                    key={row.playerId}
                    className={`perf-bar-row ${row.playerId === localSeatId ? "local" : ""}`}
                    role="row"
                  >
                    <span role="cell">{row.rank}</span>
                    <span role="cell">{row.displayName}</span>
                    <span role="cell" className="perf-total">
                      {row.performance}
                    </span>
                  </div>
                ))}
              </div>
              <button type="button" className="ghost" onClick={closePerfBar}>
                关闭
              </button>
            </div>
          </div>
        )}

        {midBoardOpen && settlementKind === "season_end" && (
          <div
            className="mid-ritual-board candidate"
            role="dialog"
            aria-modal="true"
            aria-label="系列 MVP 候选"
          >
            <h2>系列 MVP 候选</h2>
            <p className="muted">隐藏 OKR 尚未亮牌 · 排名仅供参考</p>
            <div className="ritual-rank-table" role="table" aria-label="候选排名">
              {perfRanks.map((row) => (
                <div
                  key={row.playerId}
                  className={`ritual-rank-row ${row.playerId === localSeatId ? "local" : ""}`}
                  role="row"
                >
                  <span role="cell">{row.rank}</span>
                  <span role="cell">{row.displayName}</span>
                  <span role="cell">{row.performance}</span>
                </div>
              ))}
            </div>
            <p className="candidate-lead">
              当前领先：<strong>{mvpName(state)}</strong>
            </p>
            <button type="button" className="ghost" onClick={closeSettlement}>
              关闭并回到操作区
            </button>
          </div>
        )}

        {midBoardOpen && settlementKind === "okr_reveal" && state.okrSettlements && (
          <div
            className="mid-ritual-board final victory"
            role="dialog"
            aria-modal="true"
            aria-label="系列终局板"
          >
            <header className="victory-head">
              <h2>系列终局</h2>
              {localPerspective ? (
                <p className="local-perspective">{localPerspective}</p>
              ) : null}
              <p className="mvp-banner">
                系列 MVP · <strong>{mvpName(state)}</strong>
              </p>
            </header>
            <div className="ritual-rank-table" role="table" aria-label="最终排名">
              {perfRanks.map((row) => {
                const isMvp = state.winnerId === row.playerId;
                return (
                  <div
                    key={row.playerId}
                    className={`ritual-rank-row ${isMvp ? "mvp" : ""} ${
                      row.playerId === localSeatId ? "local" : ""
                    }`}
                    role="row"
                  >
                    <span role="cell">{row.rank}</span>
                    <span role="cell">
                      {row.displayName}
                      {isMvp ? <span className="mvp-tag"> 系列 MVP</span> : null}
                    </span>
                    <span role="cell" className="perf-total">
                      {row.performance}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="settlement-okr-list ritual-okr-list">
              {state.okrSettlements.map((row: OkrEvaluation) => (
                <div key={row.playerId} className="settlement-okr-row">
                  <strong>{row.displayName}</strong>
                  <span>{row.name}</span>
                  <span className={row.achieved ? "okr-ok" : "okr-miss"}>
                    {row.achieved ? `达成 +${row.reward}` : "未达成"}
                  </span>
                </div>
              ))}
            </div>
            <button type="button" className="primary" onClick={closeSettlement}>
              关闭并回到操作区
            </button>
          </div>
        )}
      </section>

      <section
        className={`war-hand-dock local-zone ${opsBlocked ? "covered" : ""} ${
          actionBarLocked ? "bot-locked" : ""
        }`}
        aria-label="底部手牌坞"
      >
        <div className="local-hand-block">
          <div className="phase-rail" ref={phaseBarRef} tabIndex={-1}>
            {phaseRailActions.map((item, index) => (
              <button
                key={`${item.action.type}-${index}`}
                type="button"
                disabled={!item.enabled || opsBlocked || actionBarLocked}
                title={actionBarLocked ? "Bot 回合自动中" : item.reason}
                onClick={() => runLegal(item)}
              >
                {barActionLabel(item)}
              </button>
            ))}
          </div>
          {illegalHint ? <p className="hand-hint">{illegalHint}</p> : null}
          {error && <p className="error">{error}</p>}
          {selectedCardId && selectedPlayOptions.length > 1 ? (
            <div className="target-row" role="group" aria-label="出牌目标">
              <span className="target-label">选择目标</span>
              {selectedPlayOptions.map((item, index) => {
                if (item.action.type !== "PLAY_CARD") return null;
                const key = playVariantKey(item.action);
                return (
                  <button
                    key={`var-${key}-${index}`}
                    type="button"
                    className={`target-chip ${selectedVariantKey === key ? "selected" : ""}`}
                    onClick={() => setSelectedVariantKey(key)}
                  >
                    {compactVariantLabel(item, (id) => seatLabel(state, id))}
                  </button>
                );
              })}
            </div>
          ) : null}
          {activePlayer.hand.length === 0 ? (
            <p className="muted hand-empty">空手牌</p>
          ) : (
            <ul className="hand-fan" aria-label="可点选手牌" tabIndex={-1} ref={handFanRef}>
              {activePlayer.hand.map((cardId, index) => {
                const enabled = enabledPlayActions(legal, cardId);
                const isLegal = enabled.length > 0 && !opsBlocked && !actionBarLocked;
                const isSelected =
                  selectedCardId === cardId && selectedHandIndex === index;
                const plays = playActionsForCard(legal, cardId);
                const angle = isSelected ? 0 : fanAngleDeg(index, activePlayer.hand.length);
                const greyReason = !isLegal
                  ? illegalReasonForCard(
                      legal,
                      cardId,
                      state.turnPhase === "execute" &&
                        currentPlayerId === activeSeat &&
                        state.eventFlippedThisRound,
                    )
                  : undefined;
                return (
                  <li key={`${cardId}-${index}`}>
                    <button
                      type="button"
                      className={`hand-card ${
                        isLegal || isSelected ? "legal" : "illegal"
                      } ${isSelected ? "selected" : ""}`}
                      style={{ transform: `rotate(${angle}deg)` }}
                      disabled={opsBlocked || actionBarLocked}
                      title={greyReason}
                      aria-pressed={isSelected}
                      aria-disabled={!isLegal}
                      onClick={(e) => {
                        e.stopPropagation();
                        onHandCardActivate(cardId, index);
                      }}
                      onPointerDown={() => {
                        if (isLegal || opsBlocked || actionBarLocked) return;
                        clearIllegalPressTimer();
                        illegalPressTimer.current = window.setTimeout(() => {
                          setIllegalHint(
                            `为何不可：${
                              greyReason ??
                              plays.find((p) => p.reason)?.reason ??
                              "当前不可打出"
                            }`,
                          );
                        }, 420);
                      }}
                      onPointerUp={clearIllegalPressTimer}
                      onPointerLeave={clearIllegalPressTimer}
                      onPointerCancel={clearIllegalPressTimer}
                    >
                      <WarRoomPortraitCard cardId={cardId} selected={isSelected} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="wr-action-group">
          {cornerPinActions
            .filter((item) => item.action.type !== "USE_BASE_OVERTIME")
            .map((item, index) => (
              <button
                key={`pin-${item.action.type}-${index}`}
                type="button"
                className="wr-end-turn"
                disabled={!item.enabled || opsBlocked || actionBarLocked}
                title={actionBarLocked ? "Bot 回合自动中" : item.reason}
                onClick={() => runLegal(item)}
              >
                {barActionLabel(item)}
              </button>
            ))}
          <button
            type="button"
            className="primary confirm-play wr-cta"
            ref={confirmPlayRef}
            disabled={!selectedPlayAction || opsBlocked || actionBarLocked}
            onClick={confirmSelectedPlay}
          >
            确认出牌
          </button>
        </div>
      </section>

      <details className="log-drawer">
        <summary>日志</summary>
        <ul>
          {log.map((line, i) => (
            <li key={`${i}-${line}`}>{line}</li>
          ))}
        </ul>
      </details>

      {showForcedUi && forced === "c14" && interaction?.type === "C14" && renderForcedPortal(
        <section
          className="forced-window war-ritual"
          role="alertdialog"
          aria-label="C-14 响应"
          tabIndex={-1}
          ref={forcedWindowRef}
        >
          <div className="war-banner">
            <div className="hazard-bar" />
            <div className="war-stamp">反制</div>
            <h2>必须响应 C-14</h2>
            <p>
              {seatLabel(state, interaction.sourceId)} 的互动针对{" "}
              <strong>{seatLabel(state, interaction.targetId)}</strong>
              。不能跳过。
            </p>
            <div className="action-list forced-actions">
              {legal
                .filter(
                  (item) =>
                    item.action.type === "RESPOND_C14" ||
                    item.action.type === "DECLINE_C14",
                )
                .map((item, index) => (
                  <button
                    key={`c14-${item.label}-${index}`}
                    type="button"
                    className="press-hard"
                    disabled={!item.enabled}
                    title={item.reason}
                    onClick={() => runLegal(item)}
                  >
                    {item.label}
                    {!item.enabled && item.reason ? ` — ${item.reason}` : ""}
                  </button>
                ))}
            </div>
          </div>
        </section>,
      )}

      {showForcedUi && forced === "catch_up_dark_bid" && pending && !pending.resolved && renderForcedPortal(
        <section
          className="forced-window catch-up war-ritual"
          role="alertdialog"
          aria-label={pending.isCatchUp ? "跨线补开暗标" : "冲刺区暗标"}
          tabIndex={-1}
          ref={forcedWindowRef}
        >
          <div className="war-banner orange">
            <div className="hazard-bar" />
            <div className="war-stamp">{pending.isCatchUp ? "补开" : "暗标"}</div>
            <h2>{pending.isCatchUp ? "跨线补开" : "暗标冲刺"}</h2>
            <p>
              里程碑 <strong>{milestoneName(state, pending.milestoneId)}</strong>
              {pending.isCatchUp
                ? "：结算前强制补开暗标。"
                : "：全员出价后继续。"}
            </p>
            <div className="bid-row">
              <p className="bid-label">你的出价（0–{darkBidMax}）</p>
              <div className="bid-pills" role="group" aria-label="暗标出价">
                {Array.from({ length: darkBidMax + 1 }, (_, amount) => (
                  <button
                    key={`bid-pill-${amount}`}
                    type="button"
                    className={`bid-pill ${bidAmount === amount ? "selected" : ""}`}
                    onClick={() => setBidAmount(amount)}
                  >
                    {amount}
                  </button>
                ))}
              </div>
            </div>
            <div className="action-list forced-actions">
              {legal
                .filter(
                  (item) =>
                    item.action.type === "SUBMIT_DARK_BID" ||
                    item.action.type === "RESOLVE_DARK_BID",
                )
                .map((item, index) => (
                  <button
                    key={`bid-${item.label}-${index}`}
                    type="button"
                    className="press-hard"
                    disabled={!item.enabled}
                    title={item.reason}
                    onClick={() => runLegal(item)}
                  >
                    {item.label}
                    {!item.enabled && item.reason ? ` — ${item.reason}` : ""}
                  </button>
                ))}
            </div>
          </div>
        </section>,
      )}

      {sprintSwitchOpen && state.sprintSwitchInfo && renderForcedPortal(
        <section
          className="forced-window sprint info-layer war-ritual"
          role="dialog"
          aria-label="Sprint 切换"
          tabIndex={-1}
        >
          <div className="war-banner orange">
            <div className="war-stamp">切换</div>
            <h2>
              Sprint {state.sprintSwitchInfo.fromSprint} → {state.sprintSwitchInfo.toSprint}
            </h2>
            <p>
              进度归零 · 债 / Bug 清空 · 绩效结转
            </p>
            <button type="button" className="press-hard" onClick={ackSprintSwitch}>
              知道了
            </button>
          </div>
        </section>,
      )}

      {infoTip?.kind === "dark_bid_reveal" && renderForcedPortal(
        <div className="war-ritual" role="dialog" aria-label="暗标揭晓">
          <div className="war-banner orange">
            <div className="hazard-bar" />
            <div className="war-stamp">暗标揭晓</div>
            <h2>暗标揭晓</h2>
            <p>{infoTip.text}</p>
            <button type="button" className="press-hard" onClick={clearInfoTip}>
              知道了
            </button>
          </div>
        </div>,
      )}

      {crossLineOpen && renderForcedPortal(
        <div
          className="settlement-layer"
          role="dialog"
          aria-modal="true"
          aria-label="结算层"
          tabIndex={-1}
          ref={crossLineForced ? settlementLayerRef : undefined}
        >
          <div className="settlement-panel cross-line">
            <h2>跨线结算</h2>
            {interaction?.type === "C13_WINDOW" ? (
              <p>
                里程碑{" "}
                <strong>{milestoneName(state, interaction.milestoneId)}</strong>{" "}
                突破者 <strong>{seatLabel(state, interaction.breakerId)}</strong>
                。可抢功或弃权。
              </p>
            ) : state.pendingPerformanceSettlement ? (
              <p>
                里程碑{" "}
                <strong>
                  {milestoneName(state, state.pendingPerformanceSettlement.milestoneId)}
                </strong>{" "}
                突破者{" "}
                <strong>
                  {seatLabel(state, state.pendingPerformanceSettlement.breakerId)}
                </strong>
                ；绩效结算挂起中。
              </p>
            ) : (
              <p>跨线绩效排队处理中。</p>
            )}
            {interaction?.type === "C13_WINDOW" && (
              <div className="action-list forced-actions">
                {legal
                  .filter(
                    (item) =>
                      item.action.type === "RESPOND_C13" ||
                      item.action.type === "PASS_C13",
                  )
                  .map((item, index) => (
                    <button
                      key={`c13-${item.label}-${index}`}
                      type="button"
                      disabled={!item.enabled}
                      title={item.reason}
                      onClick={() => runLegal(item)}
                    >
                      {item.label}
                      {!item.enabled && item.reason ? ` — ${item.reason}` : ""}
                    </button>
                  ))}
              </div>
            )}
            {crossLineForced ? (
              <p className="muted">强制窗 · 完成响应前不会自动关闭</p>
            ) : (
              <button type="button" className="primary" onClick={closeSettlement}>
                关闭并回到操作区
              </button>
            )}
          </div>
        </div>,
      )}
      </main>
    </div>
  );
}
