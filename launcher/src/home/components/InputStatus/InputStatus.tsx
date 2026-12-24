import { Pin } from "lucide-preact";

import type { SettingsSnapshot } from "../../../contracts/preferences";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import type { getInputPresentation } from "../../presentation/inputs";

import styles from "./InputStatus.module.css";

// Live TV is always there, so it has no light.
const LIGHTS = { active: "on", connected: "on", recognized: "known", empty: "off", live: undefined } as const;

type Presentation = ReturnType<typeof getInputPresentation>;

interface Props {
  class: string;
  presentation: Presentation;
  style: SettingsSnapshot["inputStatusStyle"];
}

// An input's connection, as a word or a light, with a mark when its port is pinned.
export const InputStatus = ({ class: className, style, presentation }: Props) => {
  const { t } = useTranslation();
  const { status, statusLabel, pinned } = presentation;
  const light = style === "lights" ? LIGHTS[status] : undefined;
  if (style === "none" || (style === "lights" && !light && !pinned)) {
    return null;
  }
  return (
    <span class={className} data-input-part="status" data-status-style={style}>
      {style === "text" ? t(statusLabel) : null}
      {light ? <span class={styles.light} data-light={light} role="img" aria-label={t(statusLabel)} /> : null}
      {pinned ? (
        <span class={styles.pin} data-pinned>
          <Icon icon={Pin} />
        </span>
      ) : null}
    </span>
  );
};
