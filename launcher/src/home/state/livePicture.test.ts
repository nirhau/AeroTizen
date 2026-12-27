import { expect, test } from "vitest";

import { getCornerRect, getPictureSize } from "./livePicture";

test("the picture keeps its chosen size until the tiles need the room", () => {
  expect(getPictureSize("large", false, 1)).toEqual({ width: 640, height: 360 });
  expect(getPictureSize("large", false, 2)).toEqual({ width: 640, height: 360 });
  expect(getPictureSize("large", false, 3)).toEqual({ width: 544, height: 306 });
  expect(getPictureSize("medium", true, 2)).toEqual({ width: 384, height: 216 });
});

test("the corners follow the reading direction", () => {
  expect(getCornerRect("end", false)).toEqual({ left: 1560, top: 860, width: 320, height: 180 });
  expect(getCornerRect("end", true).left).toBe(40);
  expect(getCornerRect("start", true).left).toBe(1560);
});
