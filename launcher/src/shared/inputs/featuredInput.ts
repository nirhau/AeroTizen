import type { InputSource } from "../../contracts/launcher";

// The connected input the TV is on leads Home in a row of its own, with its live picture.
export const getFeaturedInput = (sources: readonly InputSource[]): InputSource | null =>
  sources.find((source) => source.active && source.connected !== false) ?? null;
