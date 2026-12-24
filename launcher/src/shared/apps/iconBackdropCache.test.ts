import { expect, test } from "vitest";

import { createIconBackdropCache, ICON_BACKDROP_MAX_ENTRIES, ICON_BACKDROP_STORAGE_KEY } from "./iconBackdropCache";

const memoryStorage = (initial?: string) => {
  const values = new Map<string, string>();
  if (initial !== undefined) {
    values.set(ICON_BACKDROP_STORAGE_KEY, initial);
  }
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
};

test("a remembered decision is reused after a restart while the icon is unchanged", () => {
  const storage = memoryStorage();
  createIconBackdropCache(storage).set("/icon.png", 512, 512, { kind: "flat", colour: [235, 25, 40] });
  const restarted = createIconBackdropCache(storage);
  expect(restarted.get("/icon.png", 512, 512)).toEqual({ kind: "flat", colour: [235, 25, 40] });
});

test("an icon that changed size or was never seen is read again", () => {
  const cache = createIconBackdropCache(memoryStorage());
  cache.set("/icon.png", 512, 512, { kind: "dark" });
  expect(cache.get("/icon.png", 256, 256)).toBeUndefined();
  expect(cache.get("/other.png", 512, 512)).toBeUndefined();
});

test("an icon that needs no backdrop is remembered as such", () => {
  const cache = createIconBackdropCache(memoryStorage());
  cache.set("/icon.png", 100, 100, null);
  expect(cache.get("/icon.png", 100, 100)).toBeNull();
});

test("unreadable or malformed storage is ignored", () => {
  expect(createIconBackdropCache(memoryStorage("not json")).get("/a.png", 1, 1)).toBeUndefined();
  expect(
    createIconBackdropCache(
      memoryStorage('{"/a.png":{"width":1,"height":1,"backdrop":{"kind":"flat","colour":"red"}}}'),
    ).get("/a.png", 1, 1),
  ).toBeUndefined();
  expect(createIconBackdropCache(null).get("/a.png", 1, 1)).toBeUndefined();
});

test("a full or failing storage never breaks the cache", () => {
  const cache = createIconBackdropCache({
    getItem: () => null,
    setItem: () => {
      throw new Error("quota");
    },
  });
  cache.set("/a.png", 1, 1, { kind: "light" });
  expect(cache.get("/a.png", 1, 1)).toEqual({ kind: "light" });
});

test("the cache is bounded and drops the oldest icons first", () => {
  const cache = createIconBackdropCache(memoryStorage());
  for (let i = 0; i < ICON_BACKDROP_MAX_ENTRIES + 5; i++) {
    cache.set("/icon" + i + ".png", 10, 10, { kind: "dark" });
  }
  expect(cache.get("/icon0.png", 10, 10)).toBeUndefined();
  expect(cache.get("/icon" + (ICON_BACKDROP_MAX_ENTRIES + 4) + ".png", 10, 10)).toEqual({ kind: "dark" });
});
