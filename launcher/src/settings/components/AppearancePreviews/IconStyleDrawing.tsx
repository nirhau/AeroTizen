import type { SettingsSnapshot } from "../../../contracts/preferences";

import styles from "./AppearancePreviews.module.css";

// Three unlike icons, so the drawing shows what each style does with their shapes and colours.
const SAMPLE_ICONS = [
  { shape: "play", tone: "red" },
  { shape: "ring", tone: "green" },
  { shape: "diamond", tone: "blue" },
] as const;

export const IconStyleDrawing = ({ iconStyle }: { iconStyle: SettingsSnapshot["appIconStyle"] }) => (
  <span class={styles.screen + " " + styles.middle}>
    <span class={styles.row}>
      {SAMPLE_ICONS.map(({ shape, tone }) => (
        <span key={shape} class={styles.iconTile + " " + styles[iconStyle] + " " + styles[tone]}>
          <span class={styles[shape]} />
          {iconStyle === "compact" ? <span class={styles.name} /> : null}
        </span>
      ))}
    </span>
  </span>
);
