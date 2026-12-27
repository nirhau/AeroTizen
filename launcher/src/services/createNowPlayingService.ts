import type { InputsPlatform, InputsService } from "../contracts/inputs";
import type { InputSource } from "../contracts/launcher";
import type { NowPlayingService, PreviewRect, PreviewTarget } from "../contracts/nowPlaying";
import { sourceKey } from "../shared/inputs/inputSources";

const TICK_MS = 200;
// The tile has stopped moving once it is in the same place for this many readings after the first.
const STEADY_READINGS = 2;
// Selecting another input changes the sound too, so passing over a tile must not do it.
const SWITCH_READINGS = 5;
const PREVIEW_TIMEOUT_MS = 8_000;
const RETRY_DELAY_MS = 10_000;
// Time for an app or Samsung's viewer to take the screen before the preview may return.
const OPENING_HOLD_MS = 5_000;

const sameRect = (a: PreviewRect, b: PreviewRect) =>
  a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
const sameTarget = (a: PreviewTarget | null, b: PreviewTarget | null) =>
  !!a && !!b && a.key === b.key && sameRect(a.rect, b.rect);

export const createNowPlayingService = ({
  platform,
  inputs,
  timers,
  now,
  record,
}: {
  platform: Pick<
    InputsPlatform,
    "canEmbed" | "hide" | "isHidden" | "native" | "setSource" | "showAt" | "subscribeVisibility"
  >;
  inputs: Pick<InputsService, "getSnapshot" | "load">;
  timers: Pick<Window, "setInterval" | "clearInterval" | "setTimeout" | "clearTimeout">;
  now(): number;
  record(event: string, data: Readonly<Record<string, string | number>>): void;
}): NowPlayingService => {
  let measure: (() => PreviewTarget | null) | undefined;
  let interval: number | undefined;
  let timeout: number | undefined;
  let unsubscribe: (() => void) | undefined;
  let disposed = false;
  let generation = 0;
  let opening = false;
  // The source and place of the picture on screen.
  let shown: PreviewTarget | null = null;
  let settled: PreviewTarget | null = null;
  let steadyReadings = 0;
  // Hiding the window keeps its source, so the picture returns without selecting it again.
  let selected: string | null = null;
  let heldUntil = 0;
  let retryAfter = 0;
  // The source list is read again after each return, before the preview may select a source.
  let fresh = false;
  let reading = false;

  const forgetPreview = () => {
    generation++;
    opening = false;
    shown = null;
    if (timeout !== undefined) {
      timers.clearTimeout(timeout);
      timeout = undefined;
    }
  };
  // Takes the picture off the screen, if this service put it there.
  const drop = () => {
    const onScreen = opening || shown !== null;
    forgetPreview();
    if (onScreen) {
      platform.hide();
    }
  };
  const start = (source: InputSource, target: PreviewTarget) => {
    const { key, rect } = target;
    drop();
    const id = ++generation;
    opening = true;
    const failed = () => {
      if (id !== generation) {
        return;
      }
      drop();
      selected = null;
      retryAfter = now() + RETRY_DELAY_MS;
      record("nowplaying.preview_failed", { source: key });
    };
    const stale = () => id !== generation || disposed;
    timeout = timers.setTimeout(failed, PREVIEW_TIMEOUT_MS);
    const show = () => {
      if (stale()) {
        return;
      }
      selected = key;
      try {
        platform.showAt(
          rect,
          () => {
            if (stale()) {
              // Dropped while the TV was opening it.
              if (!opening && !shown && inputs.getSnapshot().playback === "idle") {
                platform.hide();
              }
              return;
            }
            timers.clearTimeout(timeout);
            timeout = undefined;
            opening = false;
            shown = target;
            record("nowplaying.preview_shown", { source: key, ...rect });
            if (!source.active) {
              // The TV is on this input now, so its tile becomes the active one.
              inputs.load();
            }
          },
          failed,
        );
      } catch {
        failed();
      }
    };
    if (selected === key) {
      show();
      return;
    }
    selected = null;
    try {
      platform.setSource(source, show, failed);
    } catch {
      failed();
    }
  };
  const readSources = () => {
    if (reading) {
      return;
    }
    reading = true;
    inputs.load((success) => {
      reading = false;
      fresh = !!success;
    });
  };
  const tick = () => {
    if (disposed) {
      return;
    }
    // Full-screen playback owns the window; hiding it here would blank it.
    if (inputs.getSnapshot().playback !== "idle") {
      selected = null;
      forgetPreview();
      return;
    }
    if (platform.isHidden() || now() < heldUntil || !platform.canEmbed) {
      drop();
      return;
    }
    if (!fresh) {
      readSources();
      return;
    }
    const target = measure?.() ?? null;
    const source = inputs.getSnapshot().sources.find((item) => sourceKey(item) === target?.key);
    // Some firmware keeps an unplugged input active.
    if (!target || !source || source.connected === false || !sameTarget(target, settled)) {
      settled = target;
      steadyReadings = 0;
      drop();
      return;
    }
    steadyReadings++;
    const readings = source.active || selected === target.key ? STEADY_READINGS : SWITCH_READINGS;
    if (steadyReadings >= readings && !opening && !sameTarget(shown, target) && now() >= retryAfter) {
      start(source, target);
    }
  };

  return {
    mountPreview(next) {
      measure = next;
      return () => {
        if (measure === next) {
          measure = undefined;
          drop();
        }
      };
    },
    refresh() {
      if ((opening || shown) && !sameTarget(measure?.() ?? null, settled)) {
        settled = null;
        drop();
      }
    },
    release() {
      heldUntil = now() + OPENING_HOLD_MS;
      selected = null;
      drop();
    },
    start() {
      if (disposed || interval !== undefined || !platform.native) {
        return;
      }
      unsubscribe = platform.subscribeVisibility(() => {
        heldUntil = 0;
        retryAfter = 0;
        fresh = false;
        selected = null;
        settled = null;
        if (platform.isHidden()) {
          drop();
        }
      });
      interval = timers.setInterval(tick, TICK_MS);
    },
    dispose() {
      if (disposed) {
        return;
      }
      drop();
      disposed = true;
      if (interval !== undefined) {
        timers.clearInterval(interval);
      }
      unsubscribe?.();
    },
  };
};
