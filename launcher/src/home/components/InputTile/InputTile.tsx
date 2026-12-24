import type { InputSource } from "../../../contracts/launcher";
import { AppCard } from "../../../shared/components/AppCard/AppCard";
import { useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { getInputPresentation } from "../../presentation/inputs";
import { inputTileKey } from "../../state/homeTiles";
import type { HomeEnvironment } from "../../types";
import { HomeControl } from "../HomeControl/HomeControl";
import { InputArt } from "../InputArt/InputArt";
import { InputStatus } from "../InputStatus/InputStatus";
import { ReorderControls } from "../ReorderControls/ReorderControls";

import styles from "./InputTile.module.css";

// An input drawn as an app tile, so size, icon style and names apply to it unchanged.
export const InputTile = ({ env, source }: { env: HomeEnvironment; source: InputSource }) => {
  const { t } = useTranslation();
  const compactIcons = useStoreSelector(env.settings, (state) => state.appIconStyle === "compact");
  const namePosition = useStoreSelector(env.settings, (state) => state.appNamePosition);
  const nameSize = useStoreSelector(env.settings, (state) => state.appNameSize);
  const showName = useStoreSelector(env.settings, (state) => state.showAppNames);
  const statusStyle = useStoreSelector(env.settings, (state) => state.inputStatusStyle);
  const key = inputTileKey(source);
  const isMoving = useStoreSelector(env.state, (state) => state.moving === key);
  const label = env.runtime.inputs.label(source, source.type === "TV" ? t("inputs.liveTv") : undefined);
  const presentation = getInputPresentation(source, label, {
    recognized: Boolean(env.runtime.inputs.hasRecognizedDevice?.(source)),
    pinned: Boolean(env.runtime.inputs.alwaysVisible?.(source)),
  });
  const { kind, status, disconnected } = presentation;
  // Without a recognised device the picture says nothing, so the name always shows.
  const named = showName || kind === "hdmi";
  const nameBelow = namePosition === "below" && (compactIcons || named);
  return (
    <AppCard
      variant="home"
      active
      showName={named}
      compactIcons={compactIcons}
      namePosition={namePosition}
      nameSize={nameSize}
      presentation={{ title: label, artwork: [] }}
      picture={
        // Small icons keep their name, as app tiles do.
        <InputArt kind={kind} label={label} compact={compactIcons} showName={!nameBelow && (named || compactIcons)} />
      }
      renderControl={({ className, children }) => (
        <HomeControl
          env={env}
          controlKey={key}
          moving={isMoving}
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
      <InputStatus class={styles.status} style={statusStyle} presentation={presentation} />
      {isMoving ? <ReorderControls env={env} id={key} /> : null}
    </AppCard>
  );
};
