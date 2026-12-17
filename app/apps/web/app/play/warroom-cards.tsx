"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  cardFaceKeyNumber,
  cardFaceName,
  cardFaceRarity,
  cardFaceShortDesc,
  rarityGemKind,
  shellForCardId,
  WARROOM_SHELL_HEADER,
  type WarRoomShell,
} from "./warroom-chrome";

function SemanticIcon({ shell }: { shell: WarRoomShell }) {
  switch (shell) {
    case "skill":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
          <rect x="10" y="6" width="12" height="20" rx="2" fill="none" stroke="#14161F" strokeWidth="2" />
          <path d="M13 10h6M13 15h6M13 20h4" stroke="#14161F" strokeWidth="2" />
        </svg>
      );
    case "boost":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
          <circle cx="16" cy="16" r="9" fill="none" stroke="#14161F" strokeWidth="2" />
          <path d="M16 10v6l4 2" fill="none" stroke="#14161F" strokeWidth="2" />
        </svg>
      );
    case "collab":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
          <rect x="7" y="9" width="18" height="12" rx="2" fill="none" stroke="#14161F" strokeWidth="2" />
          <path d="M12 24h8" stroke="#14161F" strokeWidth="2" />
        </svg>
      );
    case "interact":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
          <path d="M10 20c0-6 4-10 6-10s6 4 6 10" fill="none" stroke="#14161F" strokeWidth="2" />
          <circle cx="16" cy="22" r="2" fill="#14161F" />
        </svg>
      );
    case "event":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
          <path d="M16 6l3 8h8l-6 5 2 8-7-5-7 5 2-8-6-5h8z" fill="#FF3B30" stroke="#14161F" strokeWidth="1.5" />
        </svg>
      );
    case "okr":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
          <path d="M10 16a6 6 0 1 1 8 5.5V24h-4v-2.5A6 6 0 0 1 10 16z" fill="none" stroke="#14161F" strokeWidth="2" />
        </svg>
      );
    case "req":
      return (
        <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden>
          <rect x="6" y="8" width="20" height="16" fill="none" stroke="#C8FF00" strokeWidth="2" />
        </svg>
      );
    case "status-bug":
    case "status-debt":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
          <circle cx="16" cy="16" r="8" fill="none" stroke="#14161F" strokeWidth="2" />
        </svg>
      );
    case "back":
      return (
        <svg viewBox="0 0 48 64" width="48" height="64" aria-hidden>
          <path d="M28 4 L12 34 h12 L18 60 L36 28 H22 Z" fill="#C8FF00" stroke="#C8FF00" strokeWidth="1" />
        </svg>
      );
    default: {
      const exhaustive: never = shell;
      return exhaustive;
    }
  }
}

function RarityGem({ cardId, shell }: { cardId: string; shell: WarRoomShell }) {
  const gem = rarityGemKind(shell, cardFaceRarity(cardId));
  if (!gem) return null;
  if (gem === "N") {
    return <span className="wr-gem wr-gem-n" aria-label="普通" />;
  }
  if (gem === "R") {
    return <span className="wr-gem wr-gem-r" aria-label="稀有" />;
  }
  return <span className="wr-gem wr-gem-e" aria-label="史诗" />;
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
  const headerInk = shell === "boost" || shell === "collab" ? "#14161F" : "#F7F4EB";

  if (shell === "back") {
    return (
      <Tag
        className={`wr-card wr-card-back ${className}`}
        data-shell="back"
        data-rarity-gem="0"
      >
        <SemanticIcon shell="back" />
      </Tag>
    );
  }

  return (
    <Tag
      className={`wr-card wr-card-portrait shell-${shell} ${selected ? "selected" : ""} ${className}`}
      data-selected={selected ? "1" : "0"}
      data-shell={shell}
      data-rarity-gem={rarityGemKind(shell, cardFaceRarity(cardId)) ? "1" : "0"}
      style={{ "--wr-header": header, "--wr-header-ink": headerInk } as CSSProperties}
    >
      <span className="wr-card-header">
        <span className="wr-card-id">{cardId}</span>
        <RarityGem cardId={cardId} shell={shell} />
      </span>
      <span className="wr-card-icon">
        <SemanticIcon shell={shell} />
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
  const pct = Math.min(100, Math.round((progress / Math.max(1, target)) * 100));
  const milestones = [40, 100, 160, 200] as const;

  return (
    <div className="wr-card wr-card-req" data-shell="req" data-rarity-gem="0">
      <div className="wr-req-header">
        <span>
          {cardId} · {reqName}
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

export function WarRoomStatusChip({
  kind,
  count,
  label,
}: {
  kind: "bug" | "debt";
  count: number;
  label: string;
}) {
  return (
    <div
      className={`wr-chip ${kind === "bug" ? "wr-chip-bug" : "wr-chip-debt"}`}
      data-shell={kind === "bug" ? "status-bug" : "status-debt"}
      data-rarity-gem="0"
    >
      <strong>
        {kind === "bug" ? "Bug" : "债"}×{count}
      </strong>
      <span>{label}</span>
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
