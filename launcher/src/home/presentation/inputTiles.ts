import type { InputKind } from "./inputs";

// Colour and glyph per device family. These are our own drawings, not the makers' logos.
const GAMEPAD =
  "<path d='M32 34h36c12 0 18 10 20 26s-8 22-18 10l-6-8H36l-6 8c-10 12-20 6-18-10s8-26 20-26z'/>" +
  "<path d='M30 46h16M38 38v16'/><path d='M62 44h.1M72 52h.1' stroke-width='8'/>";
const GLYPHS: Readonly<Record<InputKind, string>> = {
  game: GAMEPAD,
  pc: "<rect x='14' y='20' width='72' height='48' rx='5'/><path d='M34 84h32M50 68v16'/>",
  tv: "<rect x='12' y='32' width='76' height='52' rx='7'/><path d='M32 12l18 18 18-18'/>",
  box: "<rect x='12' y='42' width='76' height='30' rx='6'/><path d='M26 57h.1M40 57h.1M60 57h14'/>",
  hdmi: "<path d='M12 36h76v14L76 66H24L12 50zM32 48h36'/>",
};
const GAME_COLOURS = [
  { pattern: /xbox/i, colour: "#107c10" },
  { pattern: /playstation|ps\d/i, colour: "#0057b8" },
  { pattern: /switch|nintendo/i, colour: "#e60012" },
] as const;
const COLOURS: Readonly<Record<InputKind, string>> = {
  game: "#6d4bd1",
  pc: "#3b6ea5",
  tv: "#0f8b8d",
  box: "#8a5a2b",
  hdmi: "#4b5468",
};
const CANVAS_PX = 304;

const toDataUri = (body: string) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='" +
      CANVAS_PX +
      "' height='" +
      CANVAS_PX +
      "' viewBox='0 0 " +
      CANVAS_PX +
      " " +
      CANVAS_PX +
      "'>" +
      body +
      "</svg>",
  );

const glyph = (kind: InputKind, transform: string) =>
  "<g transform='" +
  transform +
  "' fill='none' stroke='#fff' stroke-width='6' stroke-linecap='round' " +
  "stroke-linejoin='round'>" +
  GLYPHS[kind] +
  "</g>";

export const getInputArtwork = (kind: InputKind, label: string) => {
  const family = kind === "game" ? GAME_COLOURS.find(({ pattern }) => pattern.test(label)) : undefined;
  const colour = family?.colour ?? COLOURS[kind];
  const background = "<rect width='100%' height='100%' fill='" + colour + "'/>";
  return {
    // The whole tile, for large icons.
    tile: toDataUri(background + glyph(kind, "translate(62 62) scale(1.8)")),
    // A badge in the family colour, for small icons.
    icon: toDataUri(
      "<rect width='100%' height='100%' rx='60' fill='" + colour + "'/>" + glyph(kind, "translate(27 27) scale(2.5)"),
    ),
  };
};
