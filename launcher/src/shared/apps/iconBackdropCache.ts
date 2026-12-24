import type { IconBackdrop, Rgb } from "./iconBackdrop";

// Remembers each icon's backdrop decision across launches, so it is read from the icon once, not on every start.
// An entry is only used while the icon's address and pixel size are unchanged.
export const ICON_BACKDROP_STORAGE_KEY = "aerotizen.iconBackdrop.v1";
export const ICON_BACKDROP_MAX_ENTRIES = 200;

interface Entry {
  readonly backdrop: IconBackdrop | null;
  readonly height: number;
  readonly width: number;
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

const isRgb = (value: unknown): value is Rgb =>
  Array.isArray(value) && value.length === 3 && value.every((v) => typeof v === "number" && v >= 0 && v <= 255);
const isRgbList = (value: unknown): value is Rgb[] => Array.isArray(value) && value.length === 3 && value.every(isRgb);

const isBackdrop = (value: unknown): value is IconBackdrop => {
  const item = value as Record<string, unknown> | null;
  if (!item || typeof item !== "object") {
    return false;
  }
  switch (item.kind) {
    case "edges":
      return (
        (item.axis === "x" || item.axis === "y") &&
        isRgbList(item.first) &&
        isRgbList(item.second) &&
        isRgb(item.innerFirst) &&
        isRgb(item.innerSecond)
      );
    case "frame":
      return isRgb(item.top) && isRgb(item.bottom) && isRgb(item.left) && isRgb(item.right);
    case "flat":
    case "tint":
      return isRgb(item.colour);
    case "light":
    case "dark":
      return true;
    default:
      return false;
  }
};

const isEntry = (value: unknown): value is Entry => {
  const item = value as Record<string, unknown> | null;
  return (
    !!item &&
    typeof item === "object" &&
    typeof item.width === "number" &&
    typeof item.height === "number" &&
    (item.backdrop === null || isBackdrop(item.backdrop))
  );
};

export const createIconBackdropCache = (storage: StorageLike | null) => {
  let entries: Map<string, Entry> | null = null;
  const load = () => {
    if (entries) {
      return entries;
    }
    entries = new Map();
    try {
      const parsed: unknown = JSON.parse(storage?.getItem(ICON_BACKDROP_STORAGE_KEY) ?? "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [key, entry] of Object.entries(parsed)) {
          if (isEntry(entry)) {
            entries.set(key, entry);
          }
        }
      }
    } catch {
      entries.clear();
    }
    return entries;
  };
  return {
    // undefined: nothing usable is remembered. null: remembered that this icon needs no backdrop.
    get(source: string, width: number, height: number): IconBackdrop | null | undefined {
      const entry = load().get(source);
      return entry && entry.width === width && entry.height === height ? entry.backdrop : undefined;
    },
    set(source: string, width: number, height: number, backdrop: IconBackdrop | null) {
      const all = load();
      all.delete(source);
      all.set(source, { width, height, backdrop });
      while (all.size > ICON_BACKDROP_MAX_ENTRIES) {
        all.delete(all.keys().next().value as string);
      }
      try {
        const stored: Record<string, Entry> = {};
        all.forEach((entry, key) => {
          stored[key] = entry;
        });
        storage?.setItem(ICON_BACKDROP_STORAGE_KEY, JSON.stringify(stored));
      } catch {
        // Storage may be full or unavailable. The decision is simply read again next time.
      }
    },
  };
};

const browserStorage = (): StorageLike | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

export const iconBackdropCache = createIconBackdropCache(browserStorage());
