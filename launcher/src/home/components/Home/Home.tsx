import { ArrowUp } from "lucide-preact";
import { useLayoutEffect } from "preact/hooks";

import { getHomeLayout, usesHomeAppRail } from "../../../shared/homeLayout";
import { useStore, useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { Icon } from "../../../shared/icons/Icon/Icon";
import { getFeaturedInput } from "../../../shared/inputs/featuredInput";
import { getHomeLayoutView } from "../../layouts/homeLayoutViews";
import { getHomeTiles, inputTileKey } from "../../state/homeTiles";
import type { HomeEnvironment } from "../../types";
import { AllAppsHint } from "../AllAppsHint/AllAppsHint";
import { AppActionsMenu } from "../AppActionsMenu/AppActionsMenu";
import { AppGrid } from "../AppGrid/AppGrid";
import { ContinueWatchingRow } from "../ContinueWatchingRow/ContinueWatchingRow";
import { HomeControl } from "../HomeControl/HomeControl";
import { HomeHeader } from "../HomeHeader/HomeHeader";
import { InputDock } from "../InputDock/InputDock";
import { NowPlayingTile } from "../NowPlayingTile/NowPlayingTile";
import nowPlayingStyles from "../NowPlayingTile/NowPlayingTile.module.css";
import { RenameInputDialog } from "../RenameInputDialog/RenameInputDialog";

import styles from "./Home.module.css";

interface Props {
  env: HomeEnvironment;
  onBackdropVisibilityChange(visible: boolean): void;
}

export const Home = ({ env, onBackdropVisibilityChange }: Props) => {
  const { t } = useTranslation();
  const settings = useStore(env.settings);
  const page = useStoreSelector(env.state, (state) => state.page);
  const active = useStoreSelector(env.state, (state) => state.active);
  const appsEndOffset = useStoreSelector(env.state, (state) => state.appsEndOffset);
  const draft = useStoreSelector(env.state, (state) => state.draft);
  const scroll = useStoreSelector(env.state, (state) => state.scroll);
  const { apps, inputs, items, ready } = useStore(env.inventory);
  const definition = getHomeLayout(settings.homeLayout);
  const { ProgrammeFeature, Sections, programmeCardDetails, rootClass } = getHomeLayoutView(settings.homeLayout);
  const onHome = page === "home";
  const scrollMode = onHome ? definition.scroll : "offset";
  const unifiedInputs = settings.inputsPlacement === "apps";
  const featured = getFeaturedInput(inputs);
  // The live input has a row of its own, so the other places list the rest.
  const listedInputs = featured ? inputs.filter((source) => source !== featured) : inputs;
  const tileInputs = unifiedInputs ? listedInputs : [];
  const visibleHome = getHomeTiles({
    draft,
    apps: settings.homeInitialized ? settings.home : [env.runtime.config.FIREPLACE_ID],
    inputKeys: tileInputs.map(inputTileKey),
    slots: settings.inputSlots,
    isApp: (id) => id === env.runtime.config.FIREPLACE_ID || !ready || apps.some((app) => app.id === id),
  });
  const showContinueWatching = onHome && settings.continueWatching && items.length > 0;
  const dockInputs =
    onHome &&
    definition.dockInputsWhenSpaceAllows &&
    listedInputs.length > 0 &&
    !featured &&
    !unifiedInputs &&
    !showContinueWatching &&
    visibleHome.length > 0 &&
    (usesHomeAppRail(settings) || visibleHome.length <= settings.homeCardColumns);
  const atAppsEnd = page === "apps" && scroll === appsEndOffset;
  useLayoutEffect(() => {
    const viewport = env.viewport.current;
    if (scrollMode === "offset" && viewport?.scrollTop) {
      viewport.scrollTop = 0;
    }
    env.bridge.focus();
  }, [
    env,
    page,
    scrollMode,
    apps,
    inputs,
    items,
    ready,
    settings.home,
    settings.homeInitialized,
    draft,
    settings.homeCardColumns,
    settings.homeAppLayout,
    settings.homeLayout,
    settings.inputsPlacement,
    settings.inputSlots,
    settings.continueWatching,
    settings.continueWatchingCoverArt,
    settings.clockLayout,
    settings.aeroClockStyle,
  ]);
  const homeSections = {
    apps: {
      visible: onHome && visibleHome.length > 0,
      content: (
        <AppGrid
          key="apps"
          env={env}
          ids={visibleHome}
          inputs={onHome ? tileInputs : undefined}
          apps={apps}
          settings={settings}
          page="home"
          shown={onHome}
          active={active}
          label={t("home.homeApps")}
        />
      ),
    },
    continueWatching: {
      visible: showContinueWatching,
      content: (
        <ContinueWatchingRow
          key="continueWatching"
          env={env}
          items={items}
          coverArt={settings.continueWatchingCoverArt}
          details={programmeCardDetails}
          showHeading={settings.showContinueWatchingHeading}
          visible={showContinueWatching}
        />
      ),
    },
    inputs: {
      visible: onHome && listedInputs.length > 0 && !unifiedInputs,
      content: (
        <InputDock
          key="inputs"
          env={env}
          // Not rendered while tiles stand in, so only the tiles register under the input keys.
          inputs={unifiedInputs ? [] : listedInputs}
          visible={onHome && !unifiedInputs}
          showHeading={settings.showInputsHeading}
        />
      ),
    },
  };
  return (
    <div
      class={onHome && rootClass ? styles.home + " " + rootClass : styles.home}
      data-home
      data-layout={settings.homeLayout}
      data-scroll-mode={scrollMode}
      data-expanded={settings.clockLayout === "custom" ? "true" : "false"}
    >
      {ProgrammeFeature && showContinueWatching && (
        <ProgrammeFeature env={env} items={items} onBackdropVisibilityChange={onBackdropVisibilityChange} />
      )}
      <HomeHeader env={env} />
      <div
        class={styles.viewport}
        data-home-viewport
        ref={env.viewport}
        data-scrolled={scroll > 0 ? "true" : "false"}
        data-at-apps-end={atAppsEnd ? "true" : "false"}
        aria-hidden={!active}
      >
        <div class={styles.mask} data-home-mask data-scrolled={scroll > 0 && !atAppsEnd ? "true" : "false"}>
          <div
            class={styles.maskContent}
            data-home-mask-content
            data-scrolled={scroll > 0 && !atAppsEnd ? "true" : "false"}
          >
            <main
              id="rows"
              class={styles.rows}
              data-home-content
              data-page={page}
              data-docked={dockInputs ? "true" : "false"}
              ref={env.rows}
              style={scrollMode === "offset" ? { transform: `translate3d(0, ${-scroll}px, 0)` } : undefined}
            >
              <div class={styles.page} data-home-page data-page={page} data-docked={dockInputs ? "true" : "false"}>
                {onHome && featured && (
                  <section
                    class={nowPlayingStyles.row}
                    data-home-section="nowPlaying"
                    data-rail={usesHomeAppRail(settings) ? "true" : "false"}
                    data-expanded={settings.clockLayout === "custom" ? "true" : "false"}
                    aria-label={t("home.nowPlaying")}
                  >
                    <NowPlayingTile key={inputTileKey(featured)} env={env} source={featured} />
                  </section>
                )}
                <Sections definition={definition} env={env} sections={homeSections} />
                <AppGrid
                  env={env}
                  ids={apps.map((app) => app.id)}
                  apps={apps}
                  settings={settings}
                  page="apps"
                  shown={page === "apps"}
                  active={active}
                  label={t("home.allApps")}
                />
                <AllAppsHint visible={page === "apps" && apps.length > 0} />
                <p id="apps-empty" class={styles.empty} hidden={page === "home" || apps.length > 0}>
                  {t("home.emptyApps")}
                </p>
              </div>
              {page === "apps" && apps.length > 0 && (
                <HomeControl
                  env={env}
                  controlKey="back-to-top"
                  className={styles.backToTop}
                  style={{ "--apps-end-offset": appsEndOffset + "px" }}
                  title={t("home.backToTop")}
                  preserveSelection
                >
                  <Icon icon={ArrowUp} />
                </HomeControl>
              )}
            </main>
          </div>
        </div>
      </div>
      <AppActionsMenu env={env} />
      <RenameInputDialog env={env} />
    </div>
  );
};
