import { APP_CARD_SIZE_OPTIONS } from "../../shared/apps/appCardSizes";
import { getHomeLayout, HOME_LAYOUT_OPTIONS } from "../../shared/homeLayout";
import { useTranslation } from "../../shared/i18n/useTranslation";
import { IconStyleDrawing } from "../components/AppearancePreviews/IconStyleDrawing";
import { LayoutDrawing } from "../components/AppearancePreviews/LayoutDrawing";
import { ChoiceGroup } from "../components/ChoiceGroup";
import { type NamePlacement, NamePlacementChoice } from "../components/NamePlacementChoice/NamePlacementChoice";
import { PreviewChoice } from "../components/PreviewChoice/PreviewChoice";
import { SettingsField } from "../components/SettingsField/SettingsField";
import { SettingsToggle } from "../components/SettingsToggle/SettingsToggle";
import type { SettingsSectionProps } from "../types";

import styles from "./AppearanceSettings.module.css";
import themeStyles from "./themeChoices.module.css";

const APPEARANCE_OPTIONS = (
  [
    { value: "classic", labelKey: "appearance.classic" },
    { value: "glass", labelKey: "appearance.glass" },
    { value: "pop", labelKey: "appearance.pop" },
    { value: "frost", labelKey: "appearance.frost" },
    { value: "gloss", labelKey: "appearance.gloss" },
    { value: "amethyst", labelKey: "appearance.amethyst" },
    { value: "mint", labelKey: "appearance.mint" },
    { value: "halo", labelKey: "appearance.halo" },
    { value: "retro", labelKey: "appearance.retro" },
  ] as const
).map((option) => ({ ...option, class: themeStyles.themed + " " + themeStyles[option.value] }));

const HOME_APP_LAYOUT_OPTIONS = [
  { value: "grid", labelKey: "appearance.grid" },
  { value: "scroll", labelKey: "appearance.scroll" },
] as const;

const APP_ICON_STYLE_OPTIONS = [
  { value: "fill", labelKey: "appearance.iconsLarge", drawing: <IconStyleDrawing iconStyle="fill" /> },
  { value: "compact", labelKey: "appearance.iconsSmall", drawing: <IconStyleDrawing iconStyle="compact" /> },
] as const;

const APP_NAME_SIZE_OPTIONS = [
  { value: "100", labelKey: "appearance.tiny", labelClass: styles.name100 },
  { value: "115", labelKey: "appearance.verySmall", labelClass: styles.name115 },
  { value: "130", labelKey: "appearance.small", labelClass: styles.name130 },
  { value: "145", labelKey: "appearance.medium", labelClass: styles.name145 },
  { value: "165", labelKey: "appearance.large", labelClass: styles.name165 },
  { value: "200", labelKey: "appearance.veryLarge", labelClass: styles.name200 },
] as const;

export const AppearanceSettings = ({ settings, actions }: SettingsSectionProps) => {
  const { t } = useTranslation();
  const appArrangement = getHomeLayout(settings.homeLayout).appArrangement;
  const compact = settings.appIconStyle === "compact";
  // Small icons always carry a name; large ones only when names are switched on.
  const namesVisible = compact || settings.showAppNames;
  const selectNamePlacement = (placement: NamePlacement) => {
    // With small icons the switch is left alone, so large icons keep their own choice.
    if (!compact) {
      actions.setAppNamesVisible(placement !== "none");
    }
    if (placement !== "none") {
      actions.setAppNamePosition(placement);
    }
  };
  return (
    <>
      <SettingsField title={t("appearance.launcherLayout")} topAligned>
        <PreviewChoice
          id="home-layout"
          label={t("appearance.launcherLayout")}
          value={settings.homeLayout}
          options={HOME_LAYOUT_OPTIONS.map((option) => ({
            ...option,
            drawing: (
              <LayoutDrawing
                layout={option.value}
                arrangement={settings.homeAppLayout}
                inputs={settings.inputsPlacement}
              />
            ),
          }))}
          onSelect={actions.setHomeLayout}
        />
      </SettingsField>
      <SettingsField title={t("appearance.title")} topAligned>
        <ChoiceGroup
          id="settings-appearance"
          label={t("appearance.title")}
          value={settings.theme}
          options={APPEARANCE_OPTIONS}
          onSelect={actions.setTheme}
        />
      </SettingsField>
      <SettingsField title={t("appearance.size")}>
        <ChoiceGroup
          id="home-card-columns"
          label={t("appearance.size")}
          value={String(settings.homeCardColumns)}
          options={APP_CARD_SIZE_OPTIONS}
          onSelect={(value) => actions.setHomeCardColumns(Number(value))}
        />
      </SettingsField>
      <SettingsField title={t("appearance.homeLayout")} hidden={appArrangement !== "preference"} topAligned>
        <PreviewChoice
          id="home-app-layout"
          label={t("appearance.homeLayout")}
          value={settings.homeAppLayout}
          options={HOME_APP_LAYOUT_OPTIONS.map((option) => ({
            ...option,
            drawing: <LayoutDrawing layout="standard" arrangement={option.value} inputs={settings.inputsPlacement} />,
          }))}
          onSelect={actions.setHomeAppLayout}
        />
      </SettingsField>
      <SettingsField title={t("appearance.appIcons")} topAligned>
        <PreviewChoice
          id="app-icon-style"
          label={t("appearance.appIcons")}
          value={settings.appIconStyle}
          options={APP_ICON_STYLE_OPTIONS}
          onSelect={actions.setAppIconStyle}
        />
      </SettingsField>
      <SettingsField title={t("appearance.appNames")} topAligned>
        <NamePlacementChoice
          value={namesVisible ? settings.appNamePosition : "none"}
          compact={compact}
          size={settings.appNameSize}
          onSelect={selectNamePlacement}
        />
      </SettingsField>
      <SettingsField title={t("appearance.nameSize")} hidden={!namesVisible}>
        <ChoiceGroup
          id="app-name-size"
          label={t("appearance.nameSize")}
          value={settings.appNameSize}
          options={APP_NAME_SIZE_OPTIONS}
          onSelect={actions.setAppNameSize}
        />
      </SettingsField>
      <SettingsField title={t("appearance.performanceMode")} description={t("appearance.performanceHint")}>
        <SettingsToggle
          focusKey="performance-mode"
          label={t("appearance.performanceMode")}
          checked={settings.performanceMode}
          onChange={actions.setPerformanceMode}
        />
      </SettingsField>
      <SettingsField title={t("appearance.automaticReturn")} description={t("appearance.automaticReturnHint")}>
        <SettingsToggle
          focusKey="automatic-return"
          label={t("appearance.automaticReturn")}
          checked={settings.automaticReturn}
          onChange={actions.setAutomaticReturn}
        />
      </SettingsField>
    </>
  );
};
