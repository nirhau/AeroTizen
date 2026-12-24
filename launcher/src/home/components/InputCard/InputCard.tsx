import type { InputSource } from "../../../contracts/launcher";
import { useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import text from "../../../shared/styles/text.module.css";
import { INPUT_ICONS } from "../../presentation/inputIcons";
import { getInputPresentation } from "../../presentation/inputs";
import type { HomeEnvironment } from "../../types";
import { HomeControl } from "../HomeControl/HomeControl";
import { InputStatus } from "../InputStatus/InputStatus";

import styles from "./InputCard.module.css";

export const InputCard = ({
  env,
  source,
  compact,
}: {
  env: HomeEnvironment;
  source: InputSource;
  compact: boolean;
}) => {
  const { t } = useTranslation();
  const statusStyle = useStoreSelector(env.settings, (state) => state.inputStatusStyle);
  const port = env.runtime.inputs.portName(source);
  const label = env.runtime.inputs.label(source, source.type === "TV" ? t("inputs.liveTv") : undefined);
  const presentation = getInputPresentation(source, label, {
    recognized: Boolean(env.runtime.inputs.hasRecognizedDevice?.(source)),
    pinned: Boolean(env.runtime.inputs.alwaysVisible?.(source)),
  });
  const { kind, status, disconnected } = presentation;
  return (
    <HomeControl
      env={env}
      controlKey={"input:" + source.type + ":" + source.number}
      className={styles.card}
      dataAttributes={{
        "data-input-card": "",
        "data-status": status,
        "data-disconnected": disconnected ? "true" : "false",
        "data-compact": compact ? "true" : "false",
      }}
      title={label}
    >
      <span class={styles.icon} data-input-part="icon">
        <Icon icon={INPUT_ICONS[kind]} />
      </span>
      <InputStatus class={styles.status} style={statusStyle} presentation={presentation} />
      <div class={styles.label + " " + text.truncate} data-input-part="label">
        {label}
        {label !== port && source.type !== "TV" ? (
          <div class={styles.subtitle} data-input-part="subtitle">
            {port}
          </div>
        ) : null}
      </div>
    </HomeControl>
  );
};
