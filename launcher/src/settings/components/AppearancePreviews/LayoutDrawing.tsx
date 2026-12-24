import type { SettingsSnapshot } from "../../../contracts/preferences";
import type { HomeAppArrangement, HomeLayoutId } from "../../../shared/homeLayout";

import styles from "./AppearancePreviews.module.css";

// Miniatures traced from the real 1280x720 screens, so positions and proportions match them.
const APP = { width: 220, height: 205, step: 227, left: 36, top: 96 };
const RAIL_X = [0, 1, 2, 3, 4, 5].map((index) => APP.left + index * APP.step);
const GRID_X = [38, 281, 524, 767, 1009];
const GRID_Y = [96, 338];
const CARD_X = [46, 337, 629, 921, 1213];
const CINEMA_CARD_X = [35, 325, 613, 901, 1189];
const DOCK_X = [51, 294, 538, 781];
// In a row of apps the inputs follow them; drawn as the tiles that remain in view.
const RAIL_INPUTS_FROM = 3;
const GRID_INPUTS_FROM = 6;

const tileClass = (input: boolean) => (input ? styles.inputTile : styles.appTile);

const header = (
  <g>
    {[64, 118, 173].map((x) => (
      <circle key={x} class={styles.ink} cx={x} cy={37} r={13} />
    ))}
    <rect class={styles.panel} x={515} y={16} width={250} height={50} rx={14} />
    <rect class={styles.pill} x={521} y={22} width={101} height={38} rx={10} />
    <rect class={styles.ink} x={982} y={29} width={130} height={18} rx={9} />
    <rect class={styles.ink} x={1147} y={29} width={90} height={18} rx={9} />
  </g>
);

const appRows = (arrangement: HomeAppArrangement, unified: boolean) => {
  if (arrangement === "scroll") {
    return RAIL_X.map((x, index) => (
      <rect
        key={x}
        class={tileClass(unified && index >= RAIL_INPUTS_FROM)}
        x={x}
        y={APP.top}
        width={APP.width}
        height={APP.height}
        rx={8}
      />
    ));
  }
  return GRID_Y.map((y, row) =>
    GRID_X.map((x, column) => (
      <rect
        key={x + ":" + y}
        class={tileClass(unified && row * GRID_X.length + column >= GRID_INPUTS_FROM)}
        x={x}
        y={y}
        width={230}
        height={221}
        rx={8}
      />
    )),
  );
};

const standard = (arrangement: HomeAppArrangement, unified: boolean) => {
  // A second grid row pushes Continue Watching to the bottom edge.
  const top = arrangement === "grid" ? 594 : 336;
  return (
    <g>
      {appRows(arrangement, unified)}
      <rect class={styles.ink} x={49} y={top} width={180} height={14} rx={7} />
      {CARD_X.map((x) => (
        <g key={x}>
          <rect class={styles.picture} x={x} y={top + 30} width={270} height={153} rx={8} />
          <rect class={styles.panel} x={x} y={top + 183} width={270} height={54} />
        </g>
      ))}
      {arrangement === "scroll" && !unified && (
        <g>
          <rect class={styles.ink} x={49} y={605} width={60} height={14} rx={7} />
          <rect class={styles.panel} x={44} y={638} width={980} height={100} rx={20} />
          {DOCK_X.map((x) => (
            <rect key={x} class={styles.pill} x={x} y={646} width={236} height={92} rx={16} />
          ))}
        </g>
      )}
    </g>
  );
};

const cinema = (
  <g>
    <rect class={styles.ink} x={43} y={258} width={274} height={34} rx={8} />
    <rect class={styles.muted} x={43} y={308} width={266} height={14} rx={7} />
    <rect class={styles.ink} x={43} y={331} width={166} height={7} />
    <rect class={styles.muted} x={209} y={331} width={100} height={7} />
    <rect class={styles.ink} x={43} y={528} width={180} height={14} rx={7} />
    {CINEMA_CARD_X.map((x, index) => (
      <rect
        key={x}
        class={styles.picture + (index ? "" : " " + styles.focused)}
        x={x}
        y={553}
        width={270}
        height={150}
        rx={12}
      />
    ))}
  </g>
);

export const LayoutDrawing = ({
  layout,
  arrangement,
  inputs,
}: {
  layout: HomeLayoutId;
  arrangement: HomeAppArrangement;
  inputs: SettingsSnapshot["inputsPlacement"];
}) => (
  <svg class={styles.screen} viewBox="0 0 1280 720" data-layout-drawing={layout}>
    {header}
    {layout === "cinema" ? cinema : standard(arrangement, inputs === "apps")}
  </svg>
);
