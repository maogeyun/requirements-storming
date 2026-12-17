"use client";

import {
  isWarRoomIconId,
  WARROOM_ICON_CATALOG,
  WARROOM_STATUS_ICON_IDS,
  type WarRoomIconId,
} from "./warroom-icon-catalog";

export function warRoomIconIdForCard(cardId: string): WarRoomIconId | "CARD_BACK" | null {
  if (cardId === "CARD_BACK") return "CARD_BACK";
  if (cardId in WARROOM_STATUS_ICON_IDS) {
    return WARROOM_STATUS_ICON_IDS[cardId as keyof typeof WARROOM_STATUS_ICON_IDS];
  }
  if (isWarRoomIconId(cardId)) return cardId;
  return null;
}

export function WarRoomCardIcon({
  cardId,
  size = 32,
}: {
  cardId: string;
  size?: number;
}) {
  const iconId = warRoomIconIdForCard(cardId);
  if (!iconId || iconId === "CARD_BACK") return null;
  const record = WARROOM_ICON_CATALOG[iconId];
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden
      data-icon={iconId}
      fill="none"
    >
      <g transform={record.transform}>
        {record.paths.map((path, index) => (
          <path
            key={`${iconId}-${index}`}
            d={path.d}
            fill={path.fill}
            stroke={path.stroke}
            strokeWidth={path.strokeWidth}
            strokeLinecap={path.stroke ? "round" : undefined}
            strokeLinejoin={path.stroke ? "round" : undefined}
          />
        ))}
      </g>
    </svg>
  );
}

export function WarRoomCardBackEmblem() {
  return (
    <svg
      viewBox="0 0 112 140"
      width="112"
      height="140"
      aria-hidden
      data-icon="CARD_BACK"
      fill="none"
    >
      <rect width="112" height="140" fill="#131826" />
      <rect x="1.5" y="1.5" width="109" height="137" stroke="#C8FF00" strokeWidth="3" />
      <rect
        x="29.5"
        y="34.1"
        width="53"
        height="53"
        transform="rotate(8 29.5 34.1)"
        stroke="#C8FF00"
        strokeWidth="3"
      />
      <path
        d="M56.5 46.2L64.7 74.6L40.7 71.2L56.5 46.2Z"
        fill="#C8FF00"
        stroke="#14161F"
        strokeWidth="1"
      />
      <rect x="36" y="103.6" width="40" height="4" fill="#C8FF00" />
    </svg>
  );
}
