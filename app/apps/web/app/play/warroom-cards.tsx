"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  cardFaceKeyNumber,
  cardFaceName,
  cardFaceRarity,
  cardFaceShortDesc,
  rarityGemKind,
  reqProgressFillPercent,
  REQ_PROGRESS_NUMBER_SHIFT_PX,
  shellForCardId,
  WARROOM_SHELL_HEADER,
  type WarRoomShell,
} from "./warroom-chrome";
import { WarRoomCardBackEmblem, WarRoomCardIcon } from "./warroom-icons";

function RarityGem({ cardId, shell }: { cardId: string; shell: WarRoomShell }) {
  const gem = rarityGemKind(shell, cardFaceRarity(cardId));
  if (!gem) return null;
  if (gem === "N") {
    return <span className="wr-gem wr-gem-n" aria-label="普通" data-gem="N" />;
  }
  if (gem === "R") {
    return <span className="wr-gem wr-gem-r" aria-label="稀有" data-gem="R" />;
  }
  return <span className="wr-gem wr-gem-e" aria-label="史诗" data-gem="E" />;
}

export function WarRoomPortraitCard({
  cardId,
  selected = false,
  className = "",
  as = "div",
  children,
}: {
  cardId: string;
  selected?: boolean;
  className?: string;
  as?: "div" | "span";
  children?: ReactNode;
}) {
  const shell = shellForCardId(cardId);
  const header = WARROOM_SHELL_HEADER[shell];
  const Tag = as;

  if (shell === "back") {
    return (
      <Tag
        className={`wr-card wr-card-back ${className}`}
        data-shell="back"
        data-rarity-gem="0"
        data-card-id="CARD_BACK"
      >
        <WarRoomCardBackEmblem />
      </Tag>
    );
  }

  return (
    <Tag
      className={`wr-card wr-card-portrait shell-${shell} ${selected ? "selected" : ""} ${className}`}
      data-selected={selected ? "1" : "0"}
      data-shell={shell}
      data-card-id={cardId}
      data-rarity-gem={rarityGemKind(shell, cardFaceRarity(cardId)) ? "1" : "0"}
      style={{ "--wr-header": header, "--wr-header-ink": "#F7F4EB" } as CSSProperties}
    >
      <span className="wr-card-header">
        <span className="wr-card-id">{cardId}</span>
        <RarityGem cardId={cardId} shell={shell} />
      </span>
      <span className="wr-card-icon">
        <WarRoomCardIcon cardId={cardId} size={32} />
      </span>
      <span className="wr-card-name">{cardFaceName(cardId)}</span>
      <span className="wr-card-desc">{cardFaceShortDesc(cardId)}</span>
      <span className="wr-card-key">{cardFaceKeyNumber(cardId)}</span>
      {selected ? <span className="wr-select-stroke" aria-hidden /> : null}
      {children}
    </Tag>
  );
}

export function WarRoomRequirementCard({
  cardId,
  progress,
  target,
}: {
  cardId: string;
  progress: number;
  target: number;
}) {
  const reqName = cardFaceName(cardId);
  const desc = cardFaceShortDesc(cardId);
  const stars = cardFaceKeyNumber(cardId);
  const pct = reqProgressFillPercent(progress, target);
  const milestones = [40, 100, 160, 200] as const;

  return (
    <div
      className="wr-card wr-card-req"
      data-shell="req"
      data-card-id={cardId}
      data-rarity-gem="0"
      data-req-num-shift={String(REQ_PROGRESS_NUMBER_SHIFT_PX)}
    >
      <div className="wr-req-header">
        <span>
          <b className="wr-req-id">{cardId}</b>
          <span className="wr-req-title">{reqName}</span>
        </span>
        <span className="wr-req-stars" aria-label={`难度 ${stars.length}`}>
          {stars}
        </span>
      </div>
      <div className="wr-req-track" aria-hidden>
        <div className="wr-req-fill" style={{ width: `${pct}%` }} />
        {milestones.map((mark) => {
          const left = Math.min(100, Math.round((mark / Math.max(1, target === 100 ? 100 : 200)) * 100));
          return (
            <span
              key={mark}
              className={`wr-req-node ${progress >= mark ? "hit" : ""}`}
              style={{ left: `${left}%` }}
            >
              <i />
              <em>{mark}</em>
            </span>
          );
        })}
      </div>
      <p className="wr-req-desc">{desc}</p>
    </div>
  );
}

export type WarRoomChipKind = "bug" | "personal-debt" | "public-debt" | "last" | "debt";

export function WarRoomStatusChip({
  kind,
  count,
  label,
}: {
  kind: WarRoomChipKind;
  count?: number;
  label: string;
}) {
  const resolved: Exclude<WarRoomChipKind, "debt"> =
    kind === "debt" ? "public-debt" : kind;
  const shell = resolved === "bug" ? "status-bug" : "status-debt";
  const chipClass =
    resolved === "bug"
      ? "wr-chip-bug"
      : resolved === "last"
        ? "wr-chip-last"
        : resolved === "personal-debt"
          ? "wr-chip-personal"
          : "wr-chip-public";

  return (
    <div
      className={`wr-chip ${chipClass}`}
      data-shell={shell}
      data-chip={resolved}
      data-rarity-gem="0"
      aria-label={count == null ? label : `${label} ${count}`}
    >
      <strong>{label}</strong>
    </div>
  );
}

export function WarRoomHoursCounter({
  remaining,
  budget,
}: {
  remaining: number;
  budget: number;
}) {
  const digits = String(Math.max(0, remaining)).padStart(2, "0").slice(-2);
  const pct = Math.min(100, Math.round((remaining / Math.max(1, budget)) * 100));
  return (
    <div className="wr-hours">
      <div className="wr-hours-kicker">
        <i />
        <span>工时计数</span>
        <i />
      </div>
      <div className="wr-hours-digits" aria-label={`剩余工时 ${remaining} / ${budget}h`}>
        {digits.split("").map((digit, index) => (
          <span key={`${digit}-${index}`} className="wr-flip">
            {digit}
          </span>
        ))}
        <span className="wr-hours-cap">/ {budget}h</span>
      </div>
      <div className="wr-hours-track" aria-hidden>
        <div className="wr-hours-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
