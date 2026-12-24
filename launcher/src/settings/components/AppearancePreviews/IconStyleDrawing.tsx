import type { SettingsSnapshot } from "../../../contracts/preferences";

import styles from "./AppearancePreviews.module.css";

// Three unlike icons, so the drawing shows what each style does with their shapes and colours.
const SAMPLE_ICONS = [
  { x: 40, tone: "red", shape: "M-50 -70L75 0L-50 70z" },
  { x: 450, tone: "green", shape: "M0 -75a75 75 0 1 0 .1 0zM0 -38a38 38 0 1 1 -.1 0z" },
  { x: 860, tone: "blue", shape: "M0 -80L80 0L0 80L-80 0z" },
] as const;
const TILE = { size: 380, top: 170 };

export const IconStyleDrawing = ({ iconStyle }: { iconStyle: SettingsSnapshot["appIconStyle"] }) => {
  const compact = iconStyle === "compact";
  return (
    <svg class={styles.screen} viewBox="0 0 1280 720" data-icon-drawing={iconStyle}>
      {SAMPLE_ICONS.map(({ x, tone, shape }) => (
        <g key={tone} class={styles[tone]}>
          <rect
            class={compact ? styles.plainTile : styles.tone}
            x={x}
            y={TILE.top}
            width={TILE.size}
            height={TILE.size}
            rx={22}
          />
          <path
            class={compact ? styles.tone : styles.ink}
            fill-rule="evenodd"
            d={shape}
            transform={"translate(" + (x + TILE.size / 2) + (compact ? " 320) scale(.8)" : " 360) scale(1.5)")}
          />
          {compact ? <rect class={styles.ink} x={x + 90} y={450} width={200} height={28} rx={14} /> : null}
        </g>
      ))}
    </svg>
  );
};
