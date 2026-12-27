import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { InputsSnapshot } from "../contracts/inputs";
import type { InputSource } from "../contracts/launcher";
import type { PreviewRect, PreviewTarget } from "../contracts/nowPlaying";

import { createNowPlayingService } from "./createNowPlayingService";

const RECT: PreviewRect = { left: 100, top: 300, width: 480, height: 270 };
const PC: InputSource = { type: "HDMI", number: 1, connected: true, active: true };
const LAPTOP: InputSource = { type: "HDMI", number: 2, connected: true, active: false };
const PC_TARGET: PreviewTarget = { key: "HDMI:1", rect: RECT };
// Long enough to read the sources, then see the tile in one place twice.
const SETTLE_MS = 2_000;
const RESUME_MS = 800;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const createHarness = () => {
  const calls: string[] = [];
  let snapshot: InputsSnapshot = { playback: "idle", sources: [PC], visibleSources: [PC] };
  let target: PreviewTarget | null = PC_TARGET;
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
  service.mountPreview(() => target);
  return {
    calls,
    service,
    move: (next: PreviewTarget | null) => {
      target = next;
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
  move(PC_TARGET);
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

test("another input is selected only after the focus rests on its tile", () => {
  const { calls, move, update } = createHarness();
  update({ sources: [PC, LAPTOP] });
  vi.advanceTimersByTime(SETTLE_MS);
  calls.length = 0;

  // Passing over the tile takes the picture away, but leaves the TV on its input.
  move({ key: "HDMI:2", rect: { ...RECT, left: 700 } });
  vi.advanceTimersByTime(RESUME_MS);
  expect(calls).toEqual(["hide"]);
  move(PC_TARGET);
  vi.advanceTimersByTime(RESUME_MS);
  expect(calls).toEqual(["hide", "show 100"]);

  move({ key: "HDMI:2", rect: { ...RECT, left: 700 } });
  vi.advanceTimersByTime(SETTLE_MS);
  expect(calls.slice(2)).toEqual(["hide", "source 2", "show 700"]);
});
