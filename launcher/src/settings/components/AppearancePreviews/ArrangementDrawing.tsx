import type { HomeAppArrangement } from "../../../shared/homeLayout";

import styles from "./AppearancePreviews.module.css";
import { repeat } from "./repeat";

const GRID_TILES = 10;
// More than fit across, so the last one is cut off at the edge like a scrolling row.
const RAIL_TILES = 7;

export const ArrangementDrawing = ({ arrangement }: { arrangement: HomeAppArrangement }) => (
  <span class={styles.screen + " " + styles.middle}>
    <span class={arrangement === "grid" ? styles.grid : styles.rail}>
      {repeat(arrangement === "grid" ? GRID_TILES : RAIL_TILES, styles.app)}
    </span>
  </span>
);
