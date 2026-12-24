import type { SettingsSnapshot } from "../../../contracts/preferences";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { ChoiceOption } from "../ChoiceOption/ChoiceOption";
import { ControlGroup } from "../ControlGroup/ControlGroup";

import styles from "./NamePlacementChoice.module.css";

export type NamePlacement = "none" | SettingsSnapshot["appNamePosition"];

const CAPTIONS = {
  none: "appearance.nameNone",
  inside: "appearance.nameInside",
  below: "appearance.nameBelow",
} as const;

// Each option is a small drawing of the tile it produces, so the choice can be judged by eye.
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
  return (
    <div class={styles.previews}>
      <ControlGroup id="app-name-placement" label={t("appearance.appNames")}>
        {options.map((option) => (
          <ChoiceOption
            key={option}
            id={"app-name-placement:" + option}
            selected={value === option}
            fill
            ariaLabel={t(CAPTIONS[option])}
            onSelect={() => onSelect(option)}
          >
            <span class={styles.sample} data-name-preview={option} aria-hidden="true">
              <span class={styles.tile + (compact ? " " + styles.compact : "")}>
                <span class={styles.logo} />
                {option === "inside" ? name(compact ? styles.under : styles.over) : null}
              </span>
              <span class={styles.outside}>{option === "below" ? name(styles.below) : null}</span>
            </span>
            <span class={styles.caption}>{t(CAPTIONS[option])}</span>
          </ChoiceOption>
        ))}
      </ControlGroup>
    </div>
  );
};
