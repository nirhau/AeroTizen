// Chooses the tile background for an installed app's own (package) icon.
// The icon is shown whole at its sharpest size, and the tile continues its colours instead of using a blur or a crop.

export type Rgb = readonly [number, number, number];

export type IconBackdrop =
  // An opaque wide (axis "y") or tall (axis "x") picture: each empty band continues the colour along its edge.
  | {
      readonly kind: "edges";
      readonly axis: "x" | "y";
      readonly first: readonly Rgb[];
      readonly second: readonly Rgb[];
      readonly innerFirst: Rgb;
      readonly innerSecond: Rgb;
    }
  // One flat colour forms the icon's container (a round or rounded badge): the tile continues it.
  // An opaque, nearly square picture that may not fill the tile: the tile blends the colours of its four sides.
  | { readonly kind: "frame"; readonly top: Rgb; readonly bottom: Rgb; readonly left: Rgb; readonly right: Rgb }
  | { readonly kind: "flat"; readonly colour: Rgb }
  // One strong hue: a dark tile with a soft glow of that hue.
  | { readonly kind: "tint"; readonly colour: Rgb }
  | { readonly kind: "light" }
  | { readonly kind: "dark" };

export interface IconBackdropStyle {
  readonly background: string;
  // The app name sits on the bottom of the tile, so it needs the opposite tone to read.
  readonly tone: "light" | "dark";
}

export const BACKDROP_SAMPLE_PX = 64;

const DARK: Rgb = [14, 16, 22];
const WHITE: Rgb = [250, 250, 252];
const EDGE_SAMPLES = 24;
const EDGE_OPAQUE_MIN = 0.85;
const ELONGATED_RATIO = 1.05;
const POOR_CONTRAST = 2.2;
const LIGHT_TILE_MARGIN = 0.05;
const FLAT_SHARE_MIN = 0.6;
const FLAT_DISTANCE = 14;
const HUE_SHARE_MIN = 0.35;
const HUE_SATURATION_MIN = 0.45;
const INNER_FADE_ALPHA = 0.6;

const mix = (a: Rgb, b: Rgb, amount: number): Rgb => [
  Math.round(a[0] * (1 - amount) + b[0] * amount),
  Math.round(a[1] * (1 - amount) + b[1] * amount),
  Math.round(a[2] * (1 - amount) + b[2] * amount),
];
const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const saturation = (c: Rgb) => {
  const max = Math.max(c[0], c[1], c[2]);
  return max ? (max - Math.min(c[0], c[1], c[2])) / max : 0;
};
const channel = (value: number) => {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
const relativeLuminance = (c: Rgb) => 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
const contrast = (a: Rgb, b: Rgb) => {
  const x = relativeLuminance(a) + 0.05;
  const y = relativeLuminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
};
const rgb = (c: Rgb, alpha = 1) =>
  alpha === 1 ? "rgb(" + c.join(",") + ")" : "rgba(" + c.join(",") + "," + String(alpha) + ")";

interface Box {
  readonly height: number;
  readonly width: number;
  readonly x: number;
  readonly y: number;
}

const span = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => Math.round(from + ((to - from) * i) / (count - 1)));

// `data` is RGBA of an n x n canvas in which the icon was drawn inside `box`. `aspect` is the icon's width / height.
export const analyseIconPixels = (
  data: ArrayLike<number>,
  n: number,
  box: Box,
  aspect: number,
): IconBackdrop | null => {
  const alpha = (x: number, y: number) => data[(y * n + x) * 4 + 3] / 255;
  const colour = (x: number, y: number): Rgb => {
    const i = (y * n + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const average = (points: readonly (readonly [number, number])[]): Rgb | null => {
    const sum = [0, 0, 0];
    let count = 0;
    for (const [x, y] of points) {
      if (alpha(x, y) > 0.9) {
        const c = colour(x, y);
        sum[0] += c[0];
        sum[1] += c[1];
        sum[2] += c[2];
        count++;
      }
    }
    return count ? [Math.round(sum[0] / count), Math.round(sum[1] / count), Math.round(sum[2] / count)] : null;
  };
  const left = box.x;
  const right = box.x + box.width - 1;
  const top = box.y;
  const bottom = box.y + box.height - 1;
  const xs = span(left, right, EDGE_SAMPLES);
  const ys = span(top, bottom, EDGE_SAMPLES);
  const line = (side: "top" | "bottom" | "left" | "right", inset = 0): [number, number][] => {
    const dx = Math.round(box.width * inset);
    const dy = Math.round(box.height * inset);
    if (side === "top") {
      return xs.map((x): [number, number] => [x, top + dy]);
    }
    if (side === "bottom") {
      return xs.map((x): [number, number] => [x, bottom - dy]);
    }
    return side === "left"
      ? ys.map((y): [number, number] => [left + dx, y])
      : ys.map((y): [number, number] => [right - dx, y]);
  };
  const stops = (side: "top" | "bottom" | "left" | "right"): (Rgb | null)[] => {
    const points = line(side);
    const third = Math.floor(points.length / 3);
    return [0, 1, 2].map((part) => average(points.slice(part * third, (part + 1) * third)));
  };
  let opaque = 0;
  let sampled = 0;
  for (const side of ["top", "bottom", "left", "right"] as const) {
    for (const [x, y] of line(side)) {
      sampled++;
      if (alpha(x, y) > 0.9) {
        opaque++;
      }
    }
  }
  const sides = { top: stops("top"), bottom: stops("bottom"), left: stops("left"), right: stops("right") };
  const complete = (list: (Rgb | null)[]): list is Rgb[] => list.every((c) => c !== null);
  const wide = aspect > ELONGATED_RATIO;
  const tall = 1 / aspect > ELONGATED_RATIO;
  if (
    opaque / sampled > EDGE_OPAQUE_MIN &&
    complete(sides.top) &&
    complete(sides.bottom) &&
    complete(sides.left) &&
    complete(sides.right)
  ) {
    const found: Record<"top" | "bottom" | "left" | "right", Rgb[]> = {
      top: sides.top,
      bottom: sides.bottom,
      left: sides.left,
      right: sides.right,
    };
    if (wide || tall) {
      const firstSide = wide ? "top" : "left";
      const secondSide = wide ? "bottom" : "right";
      return {
        kind: "edges",
        axis: wide ? "y" : "x",
        first: found[firstSide],
        second: found[secondSide],
        innerFirst: average(line(firstSide, 0.1)) ?? found[firstSide][1],
        innerSecond: average(line(secondSide, 0.1)) ?? found[secondSide][1],
      };
    }
    const mean = (list: readonly Rgb[]) => mix(mix(list[0], list[1], 0.5), list[2], 0.33);
    return {
      kind: "frame",
      top: mean(found.top),
      bottom: mean(found.bottom),
      left: mean(found.left),
      right: mean(found.right),
    };
  }

  const bins = new Map<string, { count: number; sum: [number, number, number]; weight: number }>();
  const visible: { alpha: number; colour: Rgb }[] = [];
  let totalWeight = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const a = alpha(x, y);
      if (a < 0.05) {
        continue;
      }
      const c = colour(x, y);
      visible.push({ alpha: a, colour: c });
      const key = (c[0] >> 6) + "," + (c[1] >> 6) + "," + (c[2] >> 6);
      const weight = a * (0.15 + saturation(c));
      const bin = bins.get(key) ?? { count: 0, sum: [0, 0, 0], weight: 0 };
      bin.count++;
      bin.sum[0] += c[0];
      bin.sum[1] += c[1];
      bin.sum[2] += c[2];
      bin.weight += weight;
      bins.set(key, bin);
      totalWeight += weight;
    }
  }
  if (!visible.length) {
    return null;
  }
  const top1 = [...bins.values()].sort((a, b) => b.weight - a.weight)[0];
  const hue: Rgb = [
    Math.round(top1.sum[0] / top1.count),
    Math.round(top1.sum[1] / top1.count),
    Math.round(top1.sum[2] / top1.count),
  ];

  // Pick the tile tone that keeps more of the icon readable. A dark tile is the default, matching the launcher.
  const unreadable = (background: Rgb) => {
    let bad = 0;
    let all = 0;
    for (const { alpha: a, colour: c } of visible) {
      all += a;
      if (a >= 0.5 && contrast(mix(background, c, a), background) < POOR_CONTRAST) {
        bad += a;
      }
    }
    return bad / all;
  };
  if (unreadable(WHITE) + LIGHT_TILE_MARGIN < unreadable(DARK)) {
    return { kind: "light" };
  }

  // A flat colour that reaches all four sides of the icon is its container (a badge): continue it.
  let near = 0;
  let seen = 0;
  const reach = { left: 0, right: 0, top: 0, bottom: 0 };
  const marginX = Math.max(2, Math.round((box.width - 1) * 0.08));
  const marginY = Math.max(2, Math.round((box.height - 1) * 0.08));
  let x0 = n;
  let x1 = 0;
  let y0 = n;
  let y1 = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (alpha(x, y) > 0.5) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
    }
  }
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const a = alpha(x, y);
      if (a < 0.5) {
        continue;
      }
      seen += a;
      if (distance(colour(x, y), hue) < FLAT_DISTANCE) {
        near += a;
        reach.left += x - x0 < marginX ? 1 : 0;
        reach.right += x1 - x < marginX ? 1 : 0;
        reach.top += y - y0 < marginY ? 1 : 0;
        reach.bottom += y1 - y < marginY ? 1 : 0;
      }
    }
  }
  const strongHue = saturation(hue) > HUE_SATURATION_MIN;
  if (seen && near / seen > FLAT_SHARE_MIN && strongHue && Object.values(reach).every((v) => v > 0)) {
    return { kind: "flat", colour: hue };
  }
  if (strongHue && top1.weight / totalWeight > HUE_SHARE_MIN) {
    return { kind: "tint", colour: hue };
  }
  return { kind: "dark" };
};

const bands = (backdrop: Extract<IconBackdrop, { kind: "edges" }>) => {
  const wide = backdrop.axis === "y";
  const along = wide ? "to right" : "to bottom";
  const across = wide ? ["to bottom", "to top"] : ["to right", "to left"];
  const place = wide ? ["top / 100% 50%", "bottom / 100% 50%"] : ["left / 50% 100%", "right / 50% 100%"];
  const inner = [backdrop.innerFirst, backdrop.innerSecond];
  const stops = [backdrop.first, backdrop.second];
  const layers: string[] = [];
  for (let i = 0; i < 2; i++) {
    // The band fades from the picture's own edge colour towards the colour found a little inside the picture.
    layers.push(
      "linear-gradient(" +
        across[i] +
        "," +
        rgb(inner[i], 0) +
        "," +
        rgb(inner[i], INNER_FADE_ALPHA) +
        ") " +
        place[i] +
        " no-repeat",
    );
  }
  for (let i = 0; i < 2; i++) {
    layers.push(
      "linear-gradient(" + along + "," + stops[i].map((c) => rgb(c)).join(",") + ") " + place[i] + " no-repeat",
    );
  }
  return layers.join(",") + "," + rgb(DARK);
};

export const iconBackdropStyle = (backdrop: IconBackdrop): IconBackdropStyle => {
  switch (backdrop.kind) {
    case "edges": {
      const bottomStops = backdrop.axis === "y" ? backdrop.second : [...backdrop.first, ...backdrop.second];
      const bottom = mix(mix(bottomStops[0], bottomStops[1], 0.5), bottomStops[2], 0.33);
      return { background: bands(backdrop), tone: relativeLuminance(bottom) > 0.45 ? "light" : "dark" };
    }
    case "frame": {
      const background =
        "linear-gradient(to right," +
        rgb(backdrop.left, 0.5) +
        "," +
        rgb(backdrop.right, 0.5) +
        "),linear-gradient(to bottom," +
        rgb(backdrop.top) +
        "," +
        rgb(backdrop.bottom) +
        ")";
      return { background, tone: relativeLuminance(backdrop.bottom) > 0.45 ? "light" : "dark" };
    }
    case "flat": {
      const lighter = mix(backdrop.colour, WHITE, 0.08);
      const darker = mix(backdrop.colour, DARK, 0.18);
      return {
        background: "linear-gradient(160deg," + rgb(lighter) + "," + rgb(darker) + ")",
        tone: relativeLuminance(darker) > 0.45 ? "light" : "dark",
      };
    }
    case "tint":
      return {
        background:
          "radial-gradient(circle at 50% 50%," +
          rgb(mix(backdrop.colour, DARK, 0.5)) +
          " 0%," +
          rgb(mix(backdrop.colour, DARK, 0.85)) +
          " 80%)",
        tone: "dark",
      };
    case "light":
      return { background: "linear-gradient(160deg,#f4f5f8,#d8dbe3)", tone: "light" };
    default:
      return { background: "linear-gradient(160deg,#2a2e38,#14161c)", tone: "dark" };
  }
};

// Reads the loaded icon once into a small canvas. Returns undefined when the browser refuses to expose its pixels.
export const readIconBackdrop = (image: HTMLImageElement): IconBackdrop | null | undefined => {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height) {
    return undefined;
  }
  try {
    const canvas = document.createElement("canvas");
    canvas.width = BACKDROP_SAMPLE_PX;
    canvas.height = BACKDROP_SAMPLE_PX;
    const context = canvas.getContext("2d");
    if (!context) {
      return undefined;
    }
    const scale = Math.min(BACKDROP_SAMPLE_PX / width, BACKDROP_SAMPLE_PX / height);
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    const x = Math.floor((BACKDROP_SAMPLE_PX - w) / 2);
    const y = Math.floor((BACKDROP_SAMPLE_PX - h) / 2);
    context.drawImage(image, x, y, w, h);
    const data = context.getImageData(0, 0, BACKDROP_SAMPLE_PX, BACKDROP_SAMPLE_PX).data;
    return analyseIconPixels(data, BACKDROP_SAMPLE_PX, { x, y, width: w, height: h }, width / height);
  } catch {
    return undefined;
  }
};
