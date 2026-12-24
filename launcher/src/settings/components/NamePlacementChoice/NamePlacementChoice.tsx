import type { SettingsSnapshot } from "../../../contracts/preferences";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { PreviewChoice } from "../PreviewChoice/PreviewChoice";

import styles from "./NamePlacementChoice.module.css";

export type NamePlacement = "none" | SettingsSnapshot["appNamePosition"];

const CAPTIONS = {
  none: "appearance.nameNone",
  inside: "appearance.nameInside",
  below: "appearance.nameBelow",
} as const;

// Each option is a drawing of the tile it produces.
export const NamePlacementChoice = ({
  value,
  compact,
  size,
  onSelect,
}: {
  value: NamePlacement;
  compact: boolean;
  size: SettingsSnapshot["appNameSize"];
  onSelect(value: NamePlacement): void;
}) => {
  const { t } = useTranslation();
  // A compact icon always has a name, so there is no nameless option for it.
  const options: readonly NamePlacement[] = compact ? ["inside", "below"] : ["none", "inside", "below"];
  const name = (className: string) => (
    <span class={className} style={{ fontSize: (13 * Number(size)) / 100 + "px" }}>
      {t("appearance.nameSample")}
    </span>
  );
  const drawing = (option: NamePlacement) => (
    <span class={styles.sample}>
      <span class={styles.tile + (compact ? " " + styles.compact : "")}>
        <span class={styles.logo} />
        {option === "inside" ? name(compact ? styles.under : styles.over) : null}
      </span>
      <span class={styles.outside}>{option === "below" ? name(styles.below) : null}</span>
    </span>
  );
  return (
    <PreviewChoice
      id="app-name-placement"
      label={t("appearance.appNames")}
      value={value}
      options={options.map((option) => ({ value: option, labelKey: CAPTIONS[option], drawing: drawing(option) }))}
      onSelect={onSelect}
    />
  );
};
