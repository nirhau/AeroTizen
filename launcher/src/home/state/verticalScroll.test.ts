import { expect, test } from "vitest";

import { getScrollOffset } from "./verticalScroll";

const ROWS = [["home-tab"], ["input:HDMI:1"], ["app:a"], ["app:b"]];
// A viewport from 112 to 1080, whose first tile ends at 480.
const PLACE = { rows: ROWS, featured: "input:HDMI:1", featuredBottom: 480, origin: 112, limit: 984, previous: 0 };

test("the live tile stays in place for the rows that fit with it, even when returning from below", () => {
  const fits = { ...PLACE, selected: "app:a", top: 520, bottom: 920 };
  expect(getScrollOffset(fits)).toBe(0);
  expect(getScrollOffset({ ...fits, previous: 368 })).toBe(0);
  expect(getScrollOffset({ ...fits, featured: null, previous: 368 })).toBe(280);
});

test("a row that does not fit with the live tile scrolls it out whole, not in part", () => {
  const below = { ...PLACE, selected: "app:b", top: 830, bottom: 1130 };
  expect(getScrollOffset({ ...below, featured: null })).toBe(146);
  expect(getScrollOffset(below)).toBe(368);
  expect(getScrollOffset({ ...below, top: 1300, bottom: 1700 })).toBe(716);
});
