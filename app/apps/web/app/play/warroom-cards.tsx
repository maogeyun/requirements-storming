"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  cardFaceKeyNumber,
  cardFaceName,
  cardFaceRarity,
  cardFaceShortDesc,
  rarityGemKind,
  reqProgressFillPercent,
  shellForCardId,
  WARROOM_SHELL_HEADER,
  type WarRoomShell,
} from "./warroom-chrome";

function CardGlyph({ cardId, shell }: { cardId: string; shell: WarRoomShell }) {
  const stroke = "#14161F";
  switch (cardId) {
    case "S-01":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-01">
          <path d="M8 22l8-12 3 4 5-7" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M7 25h18" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "S-02":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-02">
          <rect x="7" y="8" width="18" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M10 18h6M10 14h12" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "S-03":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-03">
          <circle cx="14" cy="14" r="6" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M18.5 18.5L25 25" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "S-04":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-04">
          <path d="M8 8h16v6H8zM8 18h7v6H8zM17 18h7v6h-7z" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "S-05":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-05">
          <path d="M6 20c4-8 16-8 20 0" fill="none" stroke={stroke} strokeWidth="2" />
          <circle cx="16" cy="12" r="3" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "S-06":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-06">
          <path d="M7 22V12M13 22V8M19 22v-7M25 22V10" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "S-07":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-07">
          <path d="M9 23l4-14h6l4 14" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M12 16h8" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "S-08":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="S-08">
          <path d="M16 7v18M9 14h14" stroke={stroke} strokeWidth="2" />
          <rect x="8" y="8" width="16" height="16" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "B-01":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="B-01">
          <circle cx="16" cy="16" r="8" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M16 11v5l3 2" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "B-02":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="B-02">
          <path d="M10 12h10v8a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4z" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M20 14h3a2 2 0 0 1 0 4h-3" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "B-03":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="B-03">
          <circle cx="16" cy="16" r="7" fill="none" stroke={stroke} strokeWidth="2" />
          <circle cx="16" cy="16" r="2" fill={stroke} />
          <path d="M16 7v3M16 22v3M7 16h3M22 16h3" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "B-04":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="B-04">
          <path d="M8 20c2-8 14-8 16 0" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M12 20h8v4h-8z" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "B-05":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="B-05">
          <path d="M10 22V10h5l7 6-7 6h-5z" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-01":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-01">
          <rect x="7" y="8" width="18" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M11 24h10" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-02":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-02">
          <path d="M8 10h10v14H8zM14 8h10v14H14z" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-03":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-03">
          <circle cx="11" cy="14" r="3" fill="none" stroke={stroke} strokeWidth="2" />
          <circle cx="21" cy="14" r="3" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M8 23c1-4 5-4 6 0M18 23c1-4 5-4 6 0" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-04":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-04">
          <circle cx="12" cy="12" r="3" fill="none" stroke={stroke} strokeWidth="2" />
          <circle cx="21" cy="16" r="2.5" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M7 23c1-5 9-5 10 0" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-05":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-05">
          <rect x="8" y="7" width="12" height="16" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M20 11h4v14H12" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-06":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-06">
          <path d="M16 7l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L16 19.8 10.999 22.2l1.2-5.6L8 12.8l5.6-.6z" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-07":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-07">
          <path d="M7 16h18M20 11l5 5-5 5" fill="none" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-12":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-12">
          <path d="M8 20c0-6 4-10 8-10s8 4 8 10" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M12 22h8" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-13":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-13">
          <path d="M10 22l6-14 6 14" fill="none" stroke={stroke} strokeWidth="2" />
          <path d="M12 17h8" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case "C-14":
      return (
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden data-icon="C-14">
          <path d="M9 10l14 12M23 10L9 22" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    default:
      return <SemanticIcon shell={shell} />;
  }
}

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
        <CardGlyph cardId={cardId} shell={shell} />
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
