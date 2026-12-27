import type { HomeAppArrangement, HomeLayoutId } from "../shared/homeLayout";
import type { Store } from "../shared/state/createStore";

export type TimeFormat = "12" | "24";
export type TemperatureUnit = "C" | "F";
export type DateFormat =
  "compact" | "short" | "long" | "numeric-short" | "numeric" | "day-month" | "day-month-year" | "iso" | "none";
// The live HDMI picture on Home: none, one tile for the input the TV is on, or a tile for each input.
export type LivePreview = "off" | "active" | "each";
export type Theme = "classic" | "glass" | "pop" | "frost" | "gloss" | "amethyst" | "mint" | "halo" | "retro";
// "tv" follows the TV clock. "weather" follows the weather location's time zone.
export type TimeZoneSource = "tv" | "weather";
export interface CustomGradient {
  readonly angle: number;
  readonly end: string;
  readonly start: string;
}
export interface WeatherLocation {
  readonly country_code?: string;
  readonly label?: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly name: string;
  readonly timezone?: string;
}
export interface SettingsValues {
  aeroClockStyle: "vertical" | "horizontal" | "minimal" | "bold";
  appIconStyle: "fill" | "compact";
  appNamePosition: "inside" | "below";
  appNameSize: "100" | "115" | "130" | "145" | "165" | "200";
  automaticReturn: boolean;
  background: string;
  // Names shown in aerotizen for paired Bluetooth devices, keyed by MAC address.
  bluetoothNames: Record<string, string>;
  clockLayout: "classic" | "custom";
  clockPosition: "start" | "end";
  continueWatching: boolean;
  continueWatchingApps: string[];
  continueWatchingCoverArt: boolean;
  customColour: string;
  customGradient: CustomGradient;
  dateFormat: DateFormat;
  hdmiKeepVisible: Record<string, boolean>;
  hideDisconnectedHdmi: boolean;
  home: string[];
  homeAppLayout: HomeAppArrangement;
  homeCardColumns: number;
  homeLayout: HomeLayoutId;
  inputNames: Record<string, string>;
  // Where each input was moved to among the Home apps, by tile key.
  inputSlots: Record<string, number>;
  // Inputs sit in their own row, or as tiles after the Home apps.
  inputsPlacement: "dock" | "apps";
  inputStatusStyle: "text" | "lights" | "none";
  language: string;
  livePreview: LivePreview;
  // The corner that keeps a small picture while its tile is out of view.
  livePreviewCorner: "start" | "end" | "none";
  // "auto" lines the tiles up with the Home apps.
  livePreviewPosition: "auto" | "start" | "center" | "end";
  livePreviewSize: "small" | "medium" | "large";
  numerals: "latn" | "arab";
  performanceMode: boolean;
  showAppNames: boolean;
  showContinueWatchingHeading: boolean;
  showDate: boolean;
  showInputsHeading: boolean;
  showLiveTv: boolean;
  showNetwork: boolean;
  showTime: boolean;
  showWeather: boolean;
  speed: number;
  tempUnit: TemperatureUnit;
  theme: Theme;
  timeFormat: TimeFormat;
  timeZone: TimeZoneSource;
  weatherLocation: WeatherLocation | null;
  weatherPhoto: boolean;
  weatherShowLocation: boolean;
}
export type SettingsSnapshot = Readonly<
  Omit<
    SettingsValues,
    "bluetoothNames" | "home" | "inputNames" | "weatherLocation" | "continueWatchingApps" | "hdmiKeepVisible"
  >
> & {
  readonly bluetoothNames: Readonly<Record<string, string>>;
  readonly home: readonly string[];
  readonly homeInitialized: boolean;
  readonly continueWatchingApps: readonly string[];
  readonly hdmiKeepVisible: Readonly<Record<string, boolean>>;
  readonly inputNames: Readonly<Record<string, string>>;
  readonly weatherLocation: Readonly<WeatherLocation> | null;
};
export type SettingsPreferences = Omit<SettingsValues, "home"> & { home: string[] | null };
export type SettingsDefaults = Omit<SettingsPreferences, "tempUnit" | "timeFormat"> & {
  tempUnit: TemperatureUnit | null;
  timeFormat: TimeFormat | null;
};
export interface SettingsStore extends Store<SettingsSnapshot> {
  update(patch: Partial<SettingsPreferences>): void;
}
export interface SettingsService extends SettingsStore {
  dispose(): void;
  load(): void;
}
