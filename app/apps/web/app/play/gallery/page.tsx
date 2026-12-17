"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  WarRoomPortraitCard,
  WarRoomRequirementCard,
  WarRoomStatusChip,
} from "../warroom-cards";
import {
  WARROOM_ACTION_IDS,
  WARROOM_EVENT_IDS,
  WARROOM_OKR_IDS,
  WARROOM_REQ_IDS,
  WARROOM_STATUS_IDS,
} from "../warroom-chrome";

type Board = "action" | "events" | "demand";

function boardFromParam(value: string | null): Board {
  if (value === "events" || value === "demand") return value;
  return "action";
}

function GalleryBoard({ board }: { board: Board }) {
  if (board === "action") {
    return (
      <main className="wr-gallery" data-gallery="action">
        <h1>04 · A 行动牌全集 · 23 张</h1>
        <div className="wr-gallery-grid wr-gallery-action">
          {WARROOM_ACTION_IDS.map((id) => (
            <WarRoomPortraitCard key={id} cardId={id} />
          ))}
        </div>
      </main>
    );
  }
  if (board === "events") {
    return (
      <main className="wr-gallery" data-gallery="events">
        <h1>05 · 事件 E 9 + 隐藏 OKR O 6 · 共 15 张</h1>
        <div className="wr-gallery-grid wr-gallery-events">
          {WARROOM_EVENT_IDS.map((id) => (
            <WarRoomPortraitCard key={id} cardId={id} />
          ))}
          {WARROOM_OKR_IDS.map((id) => (
            <WarRoomPortraitCard key={id} cardId={id} />
          ))}
        </div>
      </main>
    );
  }
  return (
    <main className="wr-gallery" data-gallery="demand">
      <h1>06 · 需求牌 R 6 + 状态筹码 4 + 卡背 1</h1>
      <div className="wr-gallery-req">
        {WARROOM_REQ_IDS.map((id) => (
          <WarRoomRequirementCard
            key={id}
            cardId={id}
            progress={id === "R-01" ? 0 : 80}
            target={200}
          />
        ))}
      </div>
      <div className="wr-gallery-status">
        {WARROOM_STATUS_IDS.map((id) => (
          <WarRoomStatusChip
            key={id}
            kind={
              id === "Bug"
                ? "bug"
                : id === "个人债"
                  ? "personal-debt"
                  : id === "公共债"
                    ? "public-debt"
                    : "last"
            }
            label={id}
          />
        ))}
        <WarRoomPortraitCard cardId="CARD_BACK" />
      </div>
    </main>
  );
}

function GalleryInner() {
  const params = useSearchParams();
  return <GalleryBoard board={boardFromParam(params.get("board"))} />;
}

export default function WarRoomGalleryPage() {
  return (
    <Suspense fallback={<main className="wr-gallery">加载卡面图库…</main>}>
      <GalleryInner />
    </Suspense>
  );
}
