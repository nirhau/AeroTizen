import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { InputsSnapshot } from "../contracts/inputs";
import type { InputSource } from "../contracts/launcher";
import type { PreviewRect } from "../contracts/nowPlaying";

import { createNowPlayingService } from "./createNowPlayingService";

const RECT: PreviewRect = { left: 100, top: 300, width: 480, height: 270 };
const PC: InputSource = { type: "HDMI", number: 1, connected: true, active: true };
// Long enough to read the sources, then see the tile in one place twice.
const SETTLE_MS = 2_000;
const RESUME_MS = 800;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const createHarness = () => {
  const calls: string[] = [];
  let snapshot: InputsSnapshot = { playback: "idle", sources: [PC], visibleSources: [PC] };
  let rect: PreviewRect | null = RECT;
  let hidden = false;
  let visibility = () => {};
  const service = createNowPlayingService({
    platform: {
      canEmbed: true,
      native: true,
      hide: () => calls.push("hide"),
      isHidden: () => hidden,
      setSource: (source, done) => {
        calls.push("source " + source.number);
        done();
      },
      showAt: (next, done) => {
        calls.push("show " + next.left);
        done();
      },
      subscribeVisibility: (listener) => {
        visibility = listener;
        return () => {};
      },
    },
    inputs: { getSnapshot: () => snapshot, load: (done) => done?.(true) },
    timers: window,
    now: () => Date.now(),
    record: () => {},
  });
  service.start();
  service.mountPreview(() => rect);
  return {
    calls,
    service,
    move: (next: PreviewRect | null) => {
      rect = next;
    },
    update: (next: Partial<InputsSnapshot>) => {
      snapshot = { ...snapshot, ...next };
    },
    setHidden: (value: boolean) => {
      hidden = value;
      visibility();
    },
  };
};

test("draws the current input once the tile rests, and takes it away when covered or hidden", () => {
  const { calls, move, service, setHidden } = createHarness();
  vi.advanceTimersByTime(SETTLE_MS);
  expect(calls).toEqual(["source 1", "show 100"]);

  move(null);
  service.refresh();
  expect(calls).toEqual(["source 1", "show 100", "hide"]);

  // Back in place: the picture returns quickly, without selecting the same source again.
  move(RECT);
  vi.advanceTimersByTime(RESUME_MS);
  setHidden(true);
  expect(calls).toEqual(["source 1", "show 100", "hide", "show 100", "hide"]);

  // Something else may have used the TV window meanwhile.
  setHidden(false);
  vi.advanceTimersByTime(SETTLE_MS);
  expect(calls.slice(5)).toEqual(["source 1", "show 100"]);
});

test("takes the picture away when the input is off, but not during full-screen playback", () => {
  const off = createHarness();
  vi.advanceTimersByTime(SETTLE_MS);
  // Some firmware keeps the old active flag after an unplug. Never preview it.
  off.update({ sources: [{ ...PC, connected: false, active: true }] });
  vi.advanceTimersByTime(SETTLE_MS);
  expect(off.calls).toEqual(["source 1", "show 100", "hide"]);

  const playback = createHarness();
  vi.advanceTimersByTime(SETTLE_MS);
  playback.update({ playback: "playing" });
  vi.advanceTimersByTime(SETTLE_MS);
  expect(playback.calls).toEqual(["source 1", "show 100"]);
});
