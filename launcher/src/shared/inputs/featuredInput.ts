import type { InputSource } from "../../contracts/launcher";
import type { LivePreview } from "../../contracts/preferences";

// Inputs found through IP control have no source that the TV window can show.
const canPreview = (source: InputSource) =>
  source.type === "HDMI" && source.connected !== false && source.ipControl !== true;

// The inputs that lead Home in a row of their own, with a live picture.
export const getFeaturedInputs = (sources: readonly InputSource[], preview: LivePreview): readonly InputSource[] => {
  if (preview === "off") {
    return [];
  }
  return preview === "each"
    ? sources.filter(canPreview)
    : sources.filter((source) => source.active && source.connected !== false).slice(0, 1);
};
