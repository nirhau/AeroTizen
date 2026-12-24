import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { InputsSnapshot } from "../contracts/inputs";
import type { InputSource } from "../contracts/launcher";
import type { PreviewRect } from "../contracts/nowPlaying";

import { createNowPlayingService } from "./createNowPlayingService";

const RECT: PreviewRect = { left: 100, top: 300, width: 480, height: 270 };
const PC: InputSource = { type: "HDMI", number: 1, connected: true, active: true };
// Long enough to read the sources, then see the tile in one place twice.
const SETTLE_MS = 2_000;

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
      setSource: (_source, done) => done(),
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
  expect(calls).toEqual(["show 100"]);

  move(null);
  service.refresh();
  expect(calls).toEqual(["show 100", "hide"]);

  move(RECT);
  vi.advanceTimersByTime(SETTLE_MS);
  setHidden(true);
  expect(calls).toEqual(["show 100", "hide", "show 100", "hide"]);
});

test("takes the picture away when the input is off, but not during full-screen playback", () => {
  const off = createHarness();
  vi.advanceTimersByTime(SETTLE_MS);
  // Some firmware keeps the old active flag after an unplug. Never preview it.
  off.update({ sources: [{ ...PC, connected: false, active: true }] });
  vi.advanceTimersByTime(SETTLE_MS);
  expect(off.calls).toEqual(["show 100", "hide"]);

  const playback = createHarness();
  vi.advanceTimersByTime(SETTLE_MS);
  playback.update({ playback: "playing" });
  vi.advanceTimersByTime(SETTLE_MS);
  expect(playback.calls).toEqual(["show 100"]);
});
