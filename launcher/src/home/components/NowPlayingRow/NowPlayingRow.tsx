import type { InputSource } from "../../../contracts/launcher";
import type { SettingsSnapshot } from "../../../contracts/preferences";
import { usesHomeAppRail } from "../../../shared/homeLayout";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { inputTileKey } from "../../state/homeTiles";
import { getPictureSize, TILE_FRAME_PX, TILE_GAP_PX } from "../../state/livePicture";
import type { HomeEnvironment } from "../../types";

import styles from "./NowPlayingRow.module.css";
import { NowPlayingTile } from "./NowPlayingTile";

// Centred like the app grid, or at the start like a scrolling row.
const getPosition = (settings: SettingsSnapshot) => {
  if (settings.livePreviewPosition !== "auto") {
    return settings.livePreviewPosition;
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
  const { width, height } = getPictureSize(settings.livePreviewSize, expanded, sources.length);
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
