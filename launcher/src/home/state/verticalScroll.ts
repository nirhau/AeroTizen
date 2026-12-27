// Reserve 16px for the focus outline beyond the 112px top and 80px bottom fades.
export const TOP_SCROLL_CLEARANCE = 128;
export const BOTTOM_SCROLL_CLEARANCE = 96;

interface Place {
  readonly bottom: number;
  // Where the live input's tile ends, in the same unscrolled coordinates.
  readonly featuredBottom: number;
  readonly limit: number;
  readonly origin: number;
  readonly previous: number;
  readonly top: number;
}

const getRevealOffset = ({ previous, top, bottom, origin, limit }: Place) => {
  if (bottom - previous > limit) {
    return bottom - limit;
  }
  if (top - previous < origin + TOP_SCROLL_CLEARANCE) {
    return Math.max(0, top - origin - TOP_SCROLL_CLEARANCE);
  }
  return previous;
};

export const getScrollOffset = ({
  selected,
  rows,
  featured,
  ...place
}: Place & {
  readonly featured: string | null;
  readonly rows: readonly (readonly string[])[];
  readonly selected: string;
}) => {
  if (rows[0].includes(selected) || rows[1]?.includes(selected)) {
    return 0;
  }
  const live = featured !== null && rows[1]?.[0] === featured;
  // Keep the live picture on screen for every row that fits with it.
  if (live && place.bottom <= place.limit) {
    return 0;
  }
  const offset = getRevealOffset(place);
  // The TV cannot draw part of the picture, so scroll its tile out whole when the row leaves room.
  const past = place.featuredBottom - place.origin;
  return live && offset < past && place.top - past >= place.origin ? past : offset;
};
