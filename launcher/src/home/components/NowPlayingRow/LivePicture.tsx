import { useEffect, useLayoutEffect, useRef } from "preact/hooks";

import type { InputSource } from "../../../contracts/launcher";
import type { PreviewRect, PreviewTarget } from "../../../contracts/nowPlaying";
import { getHomeLayout } from "../../../shared/homeLayout";
import { useStoreSelector } from "../../../shared/hooks/useStore";
import { getFeaturedInputs } from "../../../shared/inputs/featuredInput";
import { sourceKey } from "../../../shared/inputs/inputSources";
import { inputTileKey } from "../../state/homeTiles";
import type { HomeEnvironment } from "../../types";

// The rows fade out over this much of the bottom of the viewport, except on a layout with screens.
const BOTTOM_FADE_PX = 80;
const EDGE_INSET_PX = 2;
// Close enough together that no menu or dialog fits between two points of the largest picture.
const SAMPLE_STEPS = [0, 0.25, 0.5, 0.75, 1] as const;
// These only dim the page.
const BACKDROP_SELECTOR = "[data-menu-backdrop], [data-settings-drawer='overlay']";

// The TV draws the picture above the page, so anything over its place must take it away.
const isUncovered = (screen: Element, { left, top, width, height }: PreviewRect) =>
  SAMPLE_STEPS.every((across) =>
    SAMPLE_STEPS.every((down) => {
      const x = left + EDGE_INSET_PX + across * (width - 2 * EDGE_INSET_PX);
      const y = top + EDGE_INSET_PX + down * (height - 2 * EDGE_INSET_PX);
      const front = document.elementsFromPoint(x, y).find((element) => !element.matches(BACKDROP_SELECTOR));
      // Home takes no pointer beside Settings, so there the front is what holds the tile.
      return front !== undefined && (screen.contains(front) || front.contains(screen));
    }),
  );

const getTileRect = (screen: Element, viewport: HTMLElement, fade: number): PreviewRect | null => {
  const rect = screen.getBoundingClientRect();
  const bounds = viewport.getBoundingClientRect();
  const whole =
    rect.width > 0 &&
    rect.left >= bounds.left &&
    rect.right <= bounds.right &&
    rect.top >= bounds.top &&
    rect.bottom <= bounds.bottom - fade;
  const place = {
    left: Math.round(rect.left),
    top: Math.round(rect.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
  return whole && isUncovered(screen, place) ? place : null;
};

// The picture is only ever in its tile. Beside Settings it stays for as long as the panel leaves the tile uncovered.
const getPlace = (env: HomeEnvironment, source: InputSource): PreviewRect | null => {
  const home = env.state.getSnapshot();
  const inSettings = env.runtime.settingsUi?.isOpen() === true;
  // The TV keyboard has no known place, so the picture leaves while a name is typed.
  if ((!home.active && !inSettings) || document.activeElement?.matches("input, textarea")) {
    return null;
  }
  const screen = env.nodes.get(inputTileKey(source))?.querySelector("[data-live-screen]");
  const viewport = env.viewport.current;
  const fade = getHomeLayout(env.settings.getSnapshot().homeLayout).screens ? 0 : BOTTOM_FADE_PX;
  // The scroll is known before it starts moving the tile, so the picture never trails over other rows.
  return home.page === "home" && home.scroll === 0 && screen && viewport ? getTileRect(screen, viewport, fade) : null;
};

// Tells the TV which input to draw and where. It renders nothing itself.
export const LivePicture = ({ env }: { env: HomeEnvironment }) => {
  const service = env.runtime.nowPlaying;
  const state = useStoreSelector(env.state, (value) => value);
  // The tile last in focus keeps the picture while the focus is elsewhere.
  const followed = useRef<string | null>(null);

  useEffect(() => {
    // The TV may be on another input after a return.
    const forget = () => {
      followed.current = null;
    };
    document.addEventListener("visibilitychange", forget);
    return () => document.removeEventListener("visibilitychange", forget);
  }, []);
  useEffect(
    () =>
      service?.mountPreview((): PreviewTarget | null => {
        const { livePreview } = env.settings.getSnapshot();
        const sources = getFeaturedInputs(env.inventory.getSnapshot().inputs, livePreview);
        const find = (key: string | null) => sources.find((source) => inputTileKey(source) === key);
        const { active, selected } = env.state.getSnapshot();
        if (active && find(selected)) {
          followed.current = selected;
        }
        const source = find(followed.current) ?? sources.find((item) => item.active);
        const rect = source ? getPlace(env, source) : null;
        return source && rect ? { key: sourceKey(source), rect } : null;
      }),
    [env, service],
  );
  useLayoutEffect(() => service?.refresh(), [service, state]);
  return null;
};
