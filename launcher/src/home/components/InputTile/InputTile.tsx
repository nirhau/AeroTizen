import type { InputSource } from "../../../contracts/launcher";
import { AppCard } from "../../../shared/components/AppCard/AppCard";
import { useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { getInputPresentation } from "../../presentation/inputs";
import { getInputArtwork } from "../../presentation/inputTiles";
import type { HomeEnvironment } from "../../types";
import { HomeControl } from "../HomeControl/HomeControl";

import styles from "./InputTile.module.css";

// An input drawn as an app tile, so size, icon style and names apply to it unchanged.
export const InputTile = ({ env, source }: { env: HomeEnvironment; source: InputSource }) => {
  const { t } = useTranslation();
  const compactIcons = useStoreSelector(env.settings, (state) => state.appIconStyle === "compact");
  const namePosition = useStoreSelector(env.settings, (state) => state.appNamePosition);
  const nameSize = useStoreSelector(env.settings, (state) => state.appNameSize);
  const showName = useStoreSelector(env.settings, (state) => state.showAppNames);
  const label = env.runtime.inputs.label(source, source.type === "TV" ? t("inputs.liveTv") : undefined);
  const { kind, status, statusLabel, disconnected } = getInputPresentation(source, label, {
    recognized: Boolean(env.runtime.inputs.hasRecognizedDevice?.(source)),
    pinned: Boolean(env.runtime.inputs.alwaysVisible?.(source)),
  });
  const artwork = getInputArtwork(kind, label);
  return (
    <AppCard
      variant="home"
      active
      // Without a recognised device the picture says nothing, so the name always shows.
      showName={showName || kind === "hdmi"}
      compactIcons={compactIcons}
      namePosition={namePosition}
      nameSize={nameSize}
      presentation={{ title: label, artwork: [artwork.tile], appIcon: compactIcons ? artwork.icon : undefined }}
      renderControl={({ className, children }) => (
        <HomeControl
          env={env}
          controlKey={"input:" + source.type + ":" + source.number}
          className={className + " " + styles.tile}
          dataAttributes={{
            "data-input-tile": "",
            "data-status": status,
            "data-disconnected": disconnected ? "true" : "false",
          }}
          title={label}
        >
          {children}
        </HomeControl>
      )}
    >
      <span class={styles.status}>{t(statusLabel)}</span>
    </AppCard>
  );
};
