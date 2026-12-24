import { APP_CARD_SIZE_OPTIONS } from "../../shared/apps/appCardSizes";
import { getHomeLayout, HOME_LAYOUT_OPTIONS } from "../../shared/homeLayout";
import { useTranslation } from "../../shared/i18n/useTranslation";
import { ChoiceGroup } from "../components/ChoiceGroup";
import { type NamePlacement, NamePlacementChoice } from "../components/NamePlacementChoice/NamePlacementChoice";
import { SettingsField } from "../components/SettingsField/SettingsField";
import { SettingsToggle } from "../components/SettingsToggle/SettingsToggle";
import type { SettingsSectionProps } from "../types";

const APPEARANCE_OPTIONS = [
  { value: "classic", labelKey: "appearance.classic" },
  { value: "glass", labelKey: "appearance.glass" },
  { value: "pop", labelKey: "appearance.pop" },
  { value: "frost", labelKey: "appearance.frost" },
  { value: "gloss", labelKey: "appearance.gloss" },
  { value: "amethyst", labelKey: "appearance.amethyst" },
  { value: "mint", labelKey: "appearance.mint" },
  { value: "halo", labelKey: "appearance.halo" },
  { value: "retro", labelKey: "appearance.retro" },
] as const;

const HOME_APP_LAYOUT_OPTIONS = [
  { value: "grid", labelKey: "appearance.grid" },
  { value: "scroll", labelKey: "appearance.scroll" },
] as const;

const APP_ICON_STYLE_OPTIONS = [
  { value: "fill", labelKey: "appearance.iconsLarge" },
  { value: "compact", labelKey: "appearance.iconsSmall" },
] as const;

const APP_NAME_SIZE_OPTIONS = [
  { value: "100", labelKey: "appearance.tiny" },
  { value: "115", labelKey: "appearance.verySmall" },
  { value: "130", labelKey: "appearance.small" },
  { value: "145", labelKey: "appearance.medium" },
  { value: "165", labelKey: "appearance.large" },
  { value: "200", labelKey: "appearance.veryLarge" },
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
      <SettingsField title={t("appearance.launcherLayout")}>
        <ChoiceGroup
          id="home-layout"
          label={t("appearance.launcherLayout")}
          value={settings.homeLayout}
          options={HOME_LAYOUT_OPTIONS}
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
      <SettingsField title={t("appearance.homeLayout")} hidden={appArrangement !== "preference"}>
        <ChoiceGroup
          id="home-app-layout"
          label={t("appearance.homeLayout")}
          value={settings.homeAppLayout}
          options={HOME_APP_LAYOUT_OPTIONS}
          onSelect={actions.setHomeAppLayout}
        />
      </SettingsField>
      <SettingsField title={t("appearance.appIcons")} description={t("appearance.appIconsHint")}>
        <ChoiceGroup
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
