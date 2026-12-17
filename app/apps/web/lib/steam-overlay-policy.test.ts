import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  STEAM_OVERLAY_CHROME,
  soloPlayRequiresSteam,
  steamOverlayBlocksPlay,
} from "./steam-overlay-policy";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(webRoot, "app/globals.css"), "utf8");
const warroomCss = readFileSync(join(webRoot, "app/warroom.css"), "utf8");
const playPage = readFileSync(join(webRoot, "app/play/page.tsx"), "utf8");

function ruleBody(selector: string, source = css): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  return match?.[1] ?? "";
}

describe("steam overlay chrome", () => {
  it("does not block click-to-play cards or forced windows", () => {
    expect(steamOverlayBlocksPlay()).toBe(false);
    expect(STEAM_OVERLAY_CHROME.mustNotCover).toEqual([
      ".hand-card",
      ".stage-card.req-face",
      ".wr-end-turn",
      ".forced-window",
    ]);
    expect(soloPlayRequiresSteam()).toBe(false);
  });

  it("keeps the chrome in normal flow with clicks passing through", () => {
    const body = ruleBody(".steam-shell-chrome");
    expect(body).toMatch(/position:\s*static/);
    expect(body).toMatch(/pointer-events:\s*none/);
    expect(body).not.toMatch(/position:\s*fixed/);
    expect(body).not.toMatch(/hand-card|forced-window/);
  });

  it("leaves card and forced-window hit targets alone", () => {
    const chromeRules = css.match(/\.steam-shell-chrome[^{]*\{[^}]*\}/g)?.join("\n") ?? "";
    expect(chromeRules).not.toMatch(/hand-card|forced-window/);
    expect(chromeRules.length).toBeGreaterThan(0);
  });

  it("keeps Steam chrome outside the v2.0 war-table grid", () => {
    expect(playPage).toContain('className="play-steam-frame"');
    expect(playPage).toMatch(
      /<div className="play-steam-frame">\s*<SteamShellChrome \/>\s*<main/,
    );
    expect(playPage).not.toMatch(/war-table[\s\S]*<SteamShellChrome \/>[\s\S]*<\/main>/);
    const frame = ruleBody(".play-steam-frame");
    expect(frame).toMatch(/display:\s*flex/);
    expect(frame).toMatch(/flex-direction:\s*column/);
    expect(frame).toMatch(/height:\s*100vh/);
    const table = ruleBody(".play-steam-frame > .war-table");
    expect(table).toMatch(/height:\s*auto/);
    expect(table).toMatch(/min-height:\s*0/);
  });

  it("keeps the Steam bar under the full-viewport forced overlay", () => {
    const overlay = warroomCss.match(
      /\.forced-window,\s*\.forced-window\.catch-up,[\s\S]*?\{([^}]*)\}/,
    )?.[1] ?? "";
    expect(overlay).toMatch(/position:\s*fixed/);
    expect(overlay).toMatch(/inset:\s*0/);
    expect(overlay).toMatch(/z-index:\s*90/);
    const chrome = ruleBody(".steam-shell-chrome");
    expect(chrome).toMatch(/z-index:\s*auto/);
    expect(chrome).not.toMatch(/z-index:\s*9[0-9]/);
    expect(playPage).toContain("createPortal(node, document.body)");
  });
});
