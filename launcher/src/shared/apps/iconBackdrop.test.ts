import { expect, test } from "vitest";

import type { Rgb } from "./iconBackdrop";
import { analyseIconPixels, iconBackdropStyle } from "./iconBackdrop";

const N = 64;
type Pixel = readonly [number, number, number, number];

// Builds an n x n RGBA canvas. `paint` returns undefined for a transparent pixel.
const draw = (paint: (x: number, y: number) => Pixel | undefined) => {
  const data = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const pixel = paint(x, y) ?? [0, 0, 0, 0];
      data.set(pixel, (y * N + x) * 4);
    }
  }
  return data;
};
const full = { x: 0, y: 0, width: N, height: N };
const inCircle = (x: number, y: number, r: number) => Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) < r;

test("an opaque wide picture continues the colour along each edge", () => {
  const box = { x: 0, y: 16, width: N, height: 32 };
  const data = draw((x, y) =>
    y >= 16 && y < 48 ? [Math.round((x / N) * 255), 80, 255 - Math.round((x / N) * 255), 255] : undefined,
  );
  const result = analyseIconPixels(data, N, box, 2);
  expect(result?.kind).toBe("edges");
  if (result?.kind === "edges") {
    expect(result.axis).toBe("y");
    // The colour changes along the edge, so the first and last stops differ.
    expect(result.first[0][0]).toBeLessThan(result.first[2][0]);
  }
});

test("an opaque tall picture uses vertical bands", () => {
  const box = { x: 16, y: 0, width: 32, height: N };
  const data = draw((x) => (x >= 16 && x < 48 ? [30, 90, 200, 255] : undefined));
  const result = analyseIconPixels(data, N, box, 0.5);
  expect(result?.kind === "edges" && result.axis).toBe("x");
});

test("an opaque, nearly square picture blends its four sides", () => {
  const data = draw(() => [200, 40, 40, 255]);
  expect(analyseIconPixels(data, N, full, 1)?.kind).toBe("frame");
});

test("a flat colour badge with a glyph continues its colour", () => {
  const data = draw((x, y) => {
    if (!inCircle(x, y, 30)) {
      return undefined;
    }
    return x > 26 && x < 38 && y > 24 && y < 40 ? [255, 255, 255, 255] : [235, 25, 40, 255];
  });
  const result = analyseIconPixels(data, N, full, 1);
  expect(result?.kind).toBe("flat");
});

test("a shaded silhouette is not mistaken for a flat badge", () => {
  const data = draw((x, y) => (inCircle(x, y, 28) ? [255 - y * 2, 90 - Math.round(y / 2), 110 - y, 255] : undefined));
  expect(analyseIconPixels(data, N, full, 1)?.kind).not.toBe("flat");
});

test("a dark glyph on a transparent background gets a light tile, a light one a dark tile", () => {
  const darkIcon = draw((x, y) => (inCircle(x, y, 26) && !inCircle(x, y, 18) ? [15, 15, 20, 255] : undefined));
  const lightIcon = draw((x, y) => (inCircle(x, y, 26) && !inCircle(x, y, 18) ? [245, 245, 250, 255] : undefined));
  expect(analyseIconPixels(darkIcon, N, full, 1)?.kind).toBe("light");
  expect(analyseIconPixels(lightIcon, N, full, 1)?.kind).toBe("dark");
});

test("a fully transparent icon needs no backdrop", () => {
  expect(
    analyseIconPixels(
      draw(() => undefined),
      N,
      full,
      1,
    ),
  ).toBeNull();
});

test("backdrop styles are valid CSS gradients and report the tone of the tile", () => {
  const stops: Rgb[] = [
    [10, 20, 30],
    [20, 30, 40],
    [30, 40, 50],
  ];
  const edges = iconBackdropStyle({
    kind: "edges",
    axis: "y",
    first: stops,
    second: stops,
    innerFirst: [10, 10, 10],
    innerSecond: [10, 10, 10],
  });
  expect(edges.background).toContain(
    "linear-gradient(to right,rgb(10,20,30),rgb(20,30,40),rgb(30,40,50)) top / 100% 50% no-repeat",
  );
  expect(edges.tone).toBe("dark");
  expect(iconBackdropStyle({ kind: "light" }).tone).toBe("light");
  expect(iconBackdropStyle({ kind: "flat", colour: [250, 240, 60] }).tone).toBe("light");
  expect(iconBackdropStyle({ kind: "tint", colour: [200, 30, 40] }).background).toContain("radial-gradient");
});
