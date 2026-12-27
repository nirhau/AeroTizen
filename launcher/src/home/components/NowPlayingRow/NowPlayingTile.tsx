import type { InputSource } from "../../../contracts/launcher";
import { AppCard } from "../../../shared/components/AppCard/AppCard";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import text from "../../../shared/styles/text.module.css";
import { getInputPresentation } from "../../presentation/inputs";
import { inputTileKey } from "../../state/homeTiles";
import type { HomeEnvironment } from "../../types";
import { HomeControl } from "../HomeControl/HomeControl";
import { HomeSectionHeading } from "../HomeSectionHeading/HomeSectionHeading";
import { InputArt } from "../InputArt/InputArt";

import styles from "./NowPlayingRow.module.css";

// The heading names the input. The tile is the same as in the rows, so OK and the long-press menu work unchanged.
export const NowPlayingTile = ({ env, source }: { env: HomeEnvironment; source: InputSource }) => {
  const { t } = useTranslation();
  const label = env.runtime.inputs.label(source, source.type === "TV" ? t("inputs.liveTv") : undefined);
  const { kind } = getInputPresentation(source, label, {
    recognized: Boolean(env.runtime.inputs.hasRecognizedDevice?.(source)),
    pinned: Boolean(env.runtime.inputs.alwaysVisible?.(source)),
  });
  const title = source.active ? t("home.nowPlaying") + " · " + label : label;

  return (
    <div class={styles.item}>
      <div class={styles.heading + " " + text.truncate}>
        <HomeSectionHeading title={title} />
      </div>
      <AppCard
        variant="home"
        active
        picture={
          <div class={styles.content}>
            <div class={styles.screen} data-live-screen>
              <InputArt kind={kind} label={label} compact showName={false} />
            </div>
          </div>
        }
        renderControl={({ className, children }) => (
          <HomeControl
            env={env}
            controlKey={inputTileKey(source)}
            className={className + " " + styles.tile}
            dataAttributes={{ "data-now-playing": "" }}
            title={title}
          >
            {children}
          </HomeControl>
        )}
      />
    </div>
  );
};
