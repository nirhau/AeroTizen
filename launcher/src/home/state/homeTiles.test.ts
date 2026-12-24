import { expect, test } from "vitest";

import { getHomeTiles, getInputSlots } from "./homeTiles";

const inputKeys = ["input:HDMI:1", "input:TV:1"];
const order = (slots: Record<string, number>, apps = ["a", "b", "c"]) =>
  getHomeTiles({ draft: null, apps, inputKeys, slots, isApp: (id) => id !== "gone" });

test("inputs lead until moved, then return to where they were left", () => {
  expect(order({})).toEqual([...inputKeys, "a", "b", "c"]);
  const moved = ["a", "input:TV:1", "b", "input:HDMI:1", "c"];
  expect(order(getInputSlots(moved))).toEqual(moved);
});

test("a saved place past the end keeps the input last, and missing apps are skipped", () => {
  expect(order({ "input:HDMI:1": 9 }, ["a", "gone"])).toEqual(["input:TV:1", "a", "input:HDMI:1"]);
});
