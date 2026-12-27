import type { InputOption } from "../../../contracts/launcher";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { LayoutDrawing } from "../../components/AppearancePreviews/LayoutDrawing";
import { StatusDrawing } from "../../components/AppearancePreviews/StatusDrawing";
import { ChoiceGroup } from "../../components/ChoiceGroup";
import { PreviewChoice } from "../../components/PreviewChoice/PreviewChoice";
import { SettingsField } from "../../components/SettingsField/SettingsField";
import { SettingsSection } from "../../components/SettingsSection/SettingsSection";
import { SettingsToggle } from "../../components/SettingsToggle/SettingsToggle";
import { useSettingsEnvironment } from "../../hooks/useSettingsEnvironment";
import type { SettingsSectionProps } from "../../types";

import { InputName } from "./InputName";
import { IpControlProbe } from "./IpControlProbe";

const PREVIEW_OPTIONS = [
  { value: "off", labelKey: "inputs.previewOff" },
  { value: "active", labelKey: "inputs.previewActive" },
  { value: "each", labelKey: "inputs.previewEach" },
] as const;

const PREVIEW_SIZE_OPTIONS = [
  { value: "small", labelKey: "inputs.previewSmall" },
  { value: "medium", labelKey: "inputs.previewMedium" },
  { value: "large", labelKey: "inputs.previewLarge" },
] as const;

const PREVIEW_POSITION_OPTIONS = [
  { value: "auto", labelKey: "inputs.previewAuto" },
  { value: "start", labelKey: "clock.positionStart" },
  { value: "center", labelKey: "inputs.previewCenter" },
  { value: "end", labelKey: "clock.positionEnd" },
] as const;

const PREVIEW_CORNER_OPTIONS = [
  { value: "none", labelKey: "inputs.previewOff" },
  { value: "start", labelKey: "clock.positionStart" },
  { value: "end", labelKey: "clock.positionEnd" },
] as const;

interface Props extends SettingsSectionProps {
  inputs: readonly InputOption[];
}

export const InputSettings = ({ settings, actions, inputs }: Props) => {
  const { t } = useTranslation();
  const { services } = useSettingsEnvironment();
  const placement = (value: "dock" | "apps", labelKey: "inputs.placementDock" | "inputs.placementApps") => ({
    value,
    labelKey,
    drawing: <LayoutDrawing layout="standard" arrangement={settings.homeAppLayout} inputs={value} />,
  });
  const status = (
    value: "text" | "lights" | "none",
    labelKey: "inputs.statusStyleText" | "inputs.statusStyleLights" | "inputs.statusStyleNone",
  ) => ({ value, labelKey, drawing: <StatusDrawing style={value} /> });
  const previewOff = settings.livePreview === "off";
  return (
    <>
      <SettingsField
        title={t("inputs.preview")}
        description={t(settings.livePreview === "each" ? "inputs.previewEachHint" : "inputs.previewHint")}
      >
        <ChoiceGroup
          id="live-preview"
          label={t("inputs.preview")}
          value={settings.livePreview}
          options={PREVIEW_OPTIONS}
          onSelect={actions.setLivePreview}
        />
      </SettingsField>
      <SettingsField title={t("inputs.previewSize")} hidden={previewOff}>
        <ChoiceGroup
          id="live-preview-size"
          label={t("inputs.previewSize")}
          value={settings.livePreviewSize}
          options={PREVIEW_SIZE_OPTIONS}
          onSelect={actions.setLivePreviewSize}
        />
      </SettingsField>
      <SettingsField title={t("inputs.previewPosition")} hidden={previewOff} topAligned>
        <ChoiceGroup
          id="live-preview-position"
          label={t("inputs.previewPosition")}
          value={settings.livePreviewPosition}
          options={PREVIEW_POSITION_OPTIONS}
          onSelect={actions.setLivePreviewPosition}
        />
      </SettingsField>
      <SettingsField title={t("inputs.previewCorner")} description={t("inputs.previewCornerHint")} hidden={previewOff}>
        <ChoiceGroup
          id="live-preview-corner"
          label={t("inputs.previewCorner")}
          value={settings.livePreviewCorner}
          options={PREVIEW_CORNER_OPTIONS}
          onSelect={actions.setLivePreviewCorner}
        />
      </SettingsField>
      <SettingsField title={t("inputs.placement")} topAligned>
        <PreviewChoice
          id="inputs-placement"
          label={t("inputs.placement")}
          value={settings.inputsPlacement}
          options={[placement("dock", "inputs.placementDock"), placement("apps", "inputs.placementApps")]}
          onSelect={actions.setInputsPlacement}
        />
      </SettingsField>
      <SettingsField title={t("inputs.statusStyle")} topAligned>
        <PreviewChoice
          id="inputs-status-style"
          label={t("inputs.statusStyle")}
          value={settings.inputStatusStyle}
          options={[
            status("text", "inputs.statusStyleText"),
            status("lights", "inputs.statusStyleLights"),
            status("none", "inputs.statusStyleNone"),
          ]}
          onSelect={actions.setInputStatusStyle}
        />
      </SettingsField>
      <SettingsField title={t("inputs.liveTv")} description={t("inputs.liveTvHint")}>
        <SettingsToggle
          focusKey="live-tv-visibility"
          label={t("inputs.liveTvVisibility")}
          checked={settings.showLiveTv}
          onChange={actions.setLiveTvVisible}
        />
      </SettingsField>
      <SettingsField title={t("inputs.showHeading")} hidden={settings.inputsPlacement === "apps"}>
        <SettingsToggle
          focusKey="inputs-heading-visibility"
          label={t("inputs.showHeading")}
          checked={settings.showInputsHeading}
          onChange={actions.setInputsHeadingVisible}
        />
      </SettingsField>
      <SettingsField title={t("inputs.hideDisconnected")} description={t("inputs.hdmiHint")}>
        <SettingsToggle
          focusKey="input-visibility"
          label={t("inputs.hideDisconnected")}
          checked={settings.hideDisconnectedHdmi}
          onChange={actions.setHdmiVisibility}
        />
      </SettingsField>
      <SettingsSection
        title={t("inputs.keepVisible")}
        description={t("inputs.keepHint")}
        hidden={!settings.hideDisconnectedHdmi}
      >
        <div id="hdmi-keep-visible">
          {inputs
            .filter((input) => /^HDMI \d+$/.test(input.port))
            .map((input) => {
              const number = input.port.slice(5);
              return (
                <SettingsField key={input.port} title={t("inputs.alwaysShow", { port: input.port })}>
                  <SettingsToggle
                    focusKey={"hdmi-keep:" + number}
                    label={t("inputs.alwaysShow", { port: input.port })}
                    checked={settings.hdmiKeepVisible[number] === true}
                    onChange={(keep) => actions.setHdmiKeepVisible(number, keep)}
                  />
                </SettingsField>
              );
            })}
        </div>
      </SettingsSection>
      <SettingsSection title={t("inputs.names")}>
        <div id="input-names">
          {inputs.map((input) => (
            <InputName key={input.port} {...input} name={settings.inputNames[input.port]} actions={actions} />
          ))}
        </div>
      </SettingsSection>
      {services.canLearnIpControlInput() && <IpControlProbe />}
    </>
  );
};
