import { Icon } from "../../../shared/icons/Icon/Icon";
import { getConsoleFamily, INPUT_ICONS } from "../../presentation/inputIcons";
import type { InputKind } from "../../presentation/inputs";

import styles from "./InputArt.module.css";

// The input's picture inside an app tile: the launcher's input icons, sized like app icons.
export const InputArt = ({
  kind,
  label,
  compact,
  showName,
}: {
  kind: InputKind;
  label: string;
  compact: boolean;
  // The name belongs inside the tile, rather than under it or nowhere.
  showName: boolean;
}) => (
  <div
    class={styles.art + (compact ? " " + styles.compact : "")}
    data-input-art={kind}
    data-family={getConsoleFamily(kind, label)}
  >
    <Icon icon={INPUT_ICONS[kind]} class={styles.icon} strokeWidth={compact ? 2 : 1.5} />
    {showName ? <div class={styles.name}>{label}</div> : null}
  </div>
);
