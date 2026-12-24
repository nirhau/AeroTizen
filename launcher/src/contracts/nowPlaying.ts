// A rectangle of the 1920x1080 screen.
export interface PreviewRect {
  readonly height: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
}

// Draws the live picture of the input the TV is on inside its tile.
export interface NowPlayingService {
  dispose(): void;
  // Where the picture may be drawn now, or null while something covers or moves it.
  mountPreview(measure: () => PreviewRect | null): () => void;
  // Re-reads the preview's place at once, so the picture does not stay above a new menu.
  refresh(): void;
  // Something is about to take the screen.
  release(): void;
  start(): void;
}
