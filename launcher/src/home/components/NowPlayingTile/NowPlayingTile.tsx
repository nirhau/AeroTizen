import { useEffect, useLayoutEffect, useRef } from "preact/hooks";

import type { InputSource } from "../../../contracts/launcher";
import type { PreviewRect } from "../../../contracts/nowPlaying";
import { AppCard } from "../../../shared/components/AppCard/AppCard";
import { useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { getInputPresentation } from "../../presentation/inputs";
import { inputTileKey } from "../../state/homeTiles";
import type { HomeEnvironment } from "../../types";
import { HomeControl } from "../HomeControl/HomeControl";
import { HomeSectionHeading } from "../HomeSectionHeading/HomeSectionHeading";
import { InputArt } from "../InputArt/InputArt";

import styles from "./NowPlayingTile.module.css";

// The rows fade out over this much of the bottom of the viewport.
const BOTTOM_FADE_PX = 80;

const getPreviewRect = (node: HTMLElement, viewport: HTMLElement): PreviewRect | null => {
  const rect = node.getBoundingClientRect();
  const bounds = viewport.getBoundingClientRect();
  if (
    rect.width <= 0 ||
    rect.left < bounds.left ||
    rect.right > bounds.right ||
    rect.top < bounds.top ||
    rect.bottom > bounds.bottom - BOTTOM_FADE_PX
  ) {
    return null;
  }
  // The TV draws the picture above the page, so anything over the tile must take it away.
  const uncovered = [
    [rect.left + 2, rect.top + 2],
    [rect.right - 2, rect.top + 2],
    [rect.left + 2, rect.bottom - 2],
    [rect.right - 2, rect.bottom - 2],
    [(rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2],
  ].every(([x, y]) => node.contains(node.ownerDocument.elementFromPoint(x, y)));
  if (!uncovered) {
    return null;
  }
  return {
    left: Math.round(rect.left),
    top: Math.round(rect.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
};

// The row's heading names the input. The tile is the same as in the rows, so OK and the long-press menu work unchanged.
export const NowPlayingTile = ({ env, source }: { env: HomeEnvironment; source: InputSource }) => {
  const { t } = useTranslation();
  const screen = useRef<HTMLDivElement>(null);
  const state = useStoreSelector(env.state, (value) => value);
  const service = env.runtime.nowPlaying;
  const label = env.runtime.inputs.label(source, source.type === "TV" ? t("inputs.liveTv") : undefined);
  const { kind } = getInputPresentation(source, label, {
    recognized: Boolean(env.runtime.inputs.hasRecognizedDevice?.(source)),
    pinned: Boolean(env.runtime.inputs.alwaysVisible?.(source)),
  });
  const title = t("home.nowPlaying") + " · " + label;

  useEffect(
    () =>
      service?.mountPreview(() => {
        const node = screen.current;
        const viewport = env.viewport.current;
        const current = env.state.getSnapshot();
        const clear =
          current.active &&
          current.page === "home" &&
          // Known before the scroll starts moving the tile, so the picture never trails over other rows.
          current.scroll === 0 &&
          !current.menu &&
          !current.renaming &&
          !current.moving;
        return clear && node && viewport ? getPreviewRect(node, viewport) : null;
      }),
    [env, service],
  );
  useLayoutEffect(() => service?.refresh(), [service, state]);

  return (
    <>
      <HomeSectionHeading title={title} />
      <AppCard
        variant="home"
        active
        picture={
          <div class={styles.content}>
            <div class={styles.screen} ref={screen}>
              <InputArt kind={kind} label={label} compact showName={false} />
            </div>
          </div>
        }
        renderControl={({ className, children }) => (
          <HomeControl
            env={env}
            controlKey={inputTileKey(source)}
            className={className + " " + styles.tile}
            dataAttributes={{ "data-now-playing": "" }}
            title={title}
          >
            {children}
          </HomeControl>
        )}
      />
    </>
  );
};
