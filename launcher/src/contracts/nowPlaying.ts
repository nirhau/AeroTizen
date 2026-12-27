// A rectangle of the 1920x1080 screen.
export interface PreviewRect {
  readonly height: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
}

// The input to draw, by source key, and its place.
export interface PreviewTarget {
  readonly key: string;
  readonly rect: PreviewRect;
}

// Draws the live picture of an input inside its tile, or in a corner.
export interface NowPlayingService {
  dispose(): void;
  // What may be drawn now, or null while there is no free place for it.
  mountPreview(measure: () => PreviewTarget | null): () => void;
  // Re-reads the preview's place at once, so the picture does not stay above a new menu.
  refresh(): void;
  // Something is about to take the screen.
  release(): void;
  start(): void;
}
