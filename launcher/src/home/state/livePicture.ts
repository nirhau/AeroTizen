import type { SettingsSnapshot } from "../../contracts/preferences";

const PICTURE_WIDTHS = { small: 320, medium: 448, large: 640 } as const;
// The large clock and the Cinema layout leave less room above the apps.
const COMPACT_PICTURE_WIDTHS = { small: 288, medium: 384, large: 544 } as const;
// Multiples of 16 keep a 16:9 picture on whole pixels.
const WIDTH_STEP_PX = 16;
const ROW_WIDTH_PX = 1792;
export const TILE_FRAME_PX = 12;
export const TILE_GAP_PX = 32;

const getHeight = (width: number) => (width * 9) / 16;

// The chosen size, or the largest that lets every tile fit in the row.
export const getPictureSize = (size: SettingsSnapshot["livePreviewSize"], compact: boolean, count: number) => {
  const chosen = (compact ? COMPACT_PICTURE_WIDTHS : PICTURE_WIDTHS)[size];
  const room = (ROW_WIDTH_PX - TILE_GAP_PX * (count - 1)) / count - 2 * TILE_FRAME_PX;
  const width = Math.min(chosen, Math.floor(room / WIDTH_STEP_PX) * WIDTH_STEP_PX);
  return { width, height: getHeight(width) };
};
