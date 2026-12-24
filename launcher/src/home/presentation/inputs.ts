import type { InputSource } from "../../contracts/launcher";

// Names are matched in English and Hebrew. Hebrew words are kept long enough not to hit inside others.
const DEVICE_RULES = [
  {
    kind: "game",
    pattern: /xbox|playstation|ps\d|switch|nintendo|game|console|אקסבוקס|פלייסטיישן|נינטנדו|סו?ויץ|קונסול/i,
  },
  { kind: "pc", pattern: /pc|computer|mac|laptop|מחשב|לפטופ|מקבוק/i },
  {
    kind: "box",
    pattern: /cable|box|roku|fire|apple|shield|chromecast|blu|dvd|satellite|ממיר|כבלים|לוו?יין|סטרימר|אפל|בלו.?ריי/i,
  },
] as const;

const STATUS_LABELS = {
  live: "inputs.status.live",
  active: "inputs.status.active",
  connected: "inputs.status.connected",
  recognized: "inputs.status.recognized",
  empty: "inputs.status.empty",
} as const;

export type InputKind = "tv" | "hdmi" | (typeof DEVICE_RULES)[number]["kind"];
interface Capabilities {
  readonly pinned: boolean;
  readonly recognized: boolean;
}

const getStatus = (source: InputSource, capabilities: Capabilities): keyof typeof STATUS_LABELS => {
  if (source.type === "TV") {
    return "live";
  }
  if (source.active) {
    return "active";
  }
  if (source.connected) {
    return "connected";
  }
  if (capabilities.recognized) {
    return "recognized";
  }
  return "empty";
};

export const getInputPresentation = (source: InputSource, label: string, capabilities: Capabilities) => {
  const kind: InputKind =
    source.type === "TV" ? "tv" : (DEVICE_RULES.find((rule) => rule.pattern.test(label))?.kind ?? "hdmi");
  const status = getStatus(source, capabilities);
  return {
    kind,
    status,
    statusLabel: STATUS_LABELS[status],
    // Pinning keeps a port on screen; it says nothing about what is connected to it.
    pinned: capabilities.pinned,
    disconnected: source.connected === false && !source.active && !capabilities.recognized,
  };
};
