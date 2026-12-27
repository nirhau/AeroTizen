import type { InputSource } from "../../../contracts/launcher";
import type { SettingsSnapshot } from "../../../contracts/preferences";
import { getHomeLayout, usesHomeAppRail } from "../../../shared/homeLayout";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { inputTileKey } from "../../state/homeTiles";
import { getPictureSize, TILE_FRAME_PX, TILE_GAP_PX } from "../../state/livePicture";
import type { HomeEnvironment } from "../../types";

import styles from "./NowPlayingRow.module.css";
import { NowPlayingTile } from "./NowPlayingTile";

// Beside the greeting on a layout with screens, centred like the app grid, or at the start like a scrolling row.
const getPosition = (settings: SettingsSnapshot) => {
  if (settings.livePreviewPosition !== "auto") {
    return settings.livePreviewPosition;
  }
  if (getHomeLayout(settings.homeLayout).screens) {
    return "end";
  }
  return usesHomeAppRail(settings) ? "start" : "center";
};

export const NowPlayingRow = ({
  env,
  settings,
  sources,
}: {
  env: HomeEnvironment;
  settings: SettingsSnapshot;
  sources: readonly InputSource[];
}) => {
  const { t } = useTranslation();
  const expanded = settings.clockLayout === "custom";
  // A screen holds the apps and the other inputs too.
  const compact = expanded || getHomeLayout(settings.homeLayout).screens;
  if (!sources.length) {
    return null;
  }
  const { width, height } = getPictureSize(settings.livePreviewSize, compact, sources.length);
  return (
    <section
      class={styles.row}
      data-home-section="nowPlaying"
      data-position={getPosition(settings)}
      data-expanded={expanded ? "true" : "false"}
      style={{
        "--now-playing-width": width + "px",
        "--now-playing-height": height + "px",
        "--now-playing-frame": TILE_FRAME_PX + "px",
        "--now-playing-gap": TILE_GAP_PX + "px",
      }}
      aria-label={t("home.nowPlaying")}
    >
      {sources.map((source) => (
        <NowPlayingTile key={inputTileKey(source)} env={env} source={source} />
      ))}
    </section>
  );
};
