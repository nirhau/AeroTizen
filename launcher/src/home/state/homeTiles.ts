import type { InputSource } from "../../contracts/launcher";
import { sourceKey } from "../../shared/inputs/inputSources";

// When inputs share the app row, one list of tile ids holds both: app ids and input keys.
const INPUT_PREFIX = "input:";

export const inputTileKey = (source: InputSource) => INPUT_PREFIX + sourceKey(source);

export const isInputKey = (id: string) => id.startsWith(INPUT_PREFIX);

// Apps keep their saved order. An input goes to the place it was last moved to, and to the start until then.
export const getHomeTiles = ({
  draft,
  apps,
  inputKeys,
  slots,
  isApp,
}: {
  draft: readonly string[] | null;
  apps: readonly string[];
  inputKeys: readonly string[];
  slots: Readonly<Record<string, number>>;
  isApp(id: string): boolean;
}): readonly string[] => {
  const exists = (id: string) => (isInputKey(id) ? inputKeys.includes(id) : isApp(id));
  if (draft) {
    return draft.filter(exists);
  }
  const unplaced = inputKeys.filter((key) => slots[key] === undefined);
  const placed = inputKeys.filter((key) => slots[key] !== undefined).sort((a, b) => slots[a] - slots[b]);
  return placed.reduce<readonly string[]>(
    (tiles, key) => [...tiles.slice(0, slots[key]), key, ...tiles.slice(slots[key])],
    [...unplaced, ...apps.filter(isApp)],
  );
};

export const getInputSlots = (tiles: readonly string[]) =>
  tiles.reduce<Record<string, number>>((slots, id, index) => (isInputKey(id) ? { ...slots, [id]: index } : slots), {});
