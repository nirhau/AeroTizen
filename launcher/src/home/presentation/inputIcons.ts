import type { LucideIcon } from "lucide-preact";
import { Gamepad2, HdmiPort, Monitor, RectangleEllipsis, Tv } from "lucide-preact";

import type { InputKind } from "./inputs";

export const INPUT_ICONS = {
  tv: Tv,
  game: Gamepad2,
  pc: Monitor,
  box: RectangleEllipsis,
  hdmi: HdmiPort,
} satisfies Record<InputKind, LucideIcon>;

// Consoles with a colour of their own. Everything else wears the theme's tile.
const CONSOLE_FAMILIES = [
  { family: "xbox", pattern: /xbox|אקסבוקס/i },
  { family: "playstation", pattern: /playstation|ps\d|פלייסטיישן/i },
  { family: "nintendo", pattern: /switch|nintendo|נינטנדו|סו?ויץ/i },
] as const;

export const getConsoleFamily = (kind: InputKind, label: string) =>
  kind === "game" ? CONSOLE_FAMILIES.find(({ pattern }) => pattern.test(label))?.family : undefined;
