const { test, expect } = require("./launcher_fixture.cjs");
const { watcherStatus } = require("./watcher_helpers.cjs");

test("the Hebrew HDMI dock keeps space between cards", async ({ page }) => {
  await page.route("https://**/*", (route) => route.fulfill({ body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) => route.fulfill({ body: "{}" }));
  await page.addInitScript(() => {
    localStorage.setItem(
      "aerotizen.settings.v1",
      JSON.stringify({
        background: "black",
        hideDisconnectedHdmi: true,
        home: ["demo0"],
        language: "he",
        performanceMode: true,
        showLiveTv: false,
        showWeather: false,
        theme: "glass",
      }),
    );
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const cards = page.locator("[data-input-dock] [data-input-card]");
  await expect(cards).toHaveCount(2);
  const [right, left] = await Promise.all([cards.first().boundingBox(), cards.last().boundingBox()]);
  expect(right.x - (left.x + left.width)).toBeGreaterThan(0);
});

test("selecting an HDMI input opens the Samsung viewer", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://**/*", (route) => route.fulfill({ body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) =>
    route.fulfill({ json: watcherStatus(route.request().url()) }),
  );
  await page.addInitScript(() => {
    if (!localStorage.getItem("aerotizen.settings.v1")) {
      localStorage.setItem("aerotizen.settings.v1", JSON.stringify({ background: "black", showWeather: false }));
    }
    window.hdmiCalls = [];
    window.tizen = {
      application: {
        getAppsInfo: (done) => done([]),
        launch(id, done) {
          window.hdmiCalls.push(id);
          done();
        },
      },
      systeminfo: {
        getPropertyValue(name, done) {
          if (name === "VIDEOSOURCE") done({ connected: [{ type: "HDMI", number: 2 }], disconnected: [] });
        },
      },
      tvwindow: {
        setSource(source, done) {
          window.hdmiCalls.push(source.type + " " + source.number);
          done();
        },
        show(done) {
          window.hdmiCalls.push("embedded");
          done();
        },
      },
    };
  });
  await page.goto("/");
  await expect(page).toHaveTitle("aerotizen");
  const hdmiTile = page.getByRole("button", { name: "HDMI 2", exact: true });
  await hdmiTile.click();
  await expect.poll(() => page.evaluate(() => window.hdmiCalls)).toEqual(["HDMI 2", "org.tizen.tv-viewer"]);
  await expect(page.locator("body")).not.toHaveClass(/\btv\b/);
  expect(errors).toEqual([]);
});
// Flow: connected HDMI tile -> unplug/switch -> updated status or usable Home.
async function mockInput(page, { sourceType = "HDMI" } = {}) {
  await page.route("https://**/*", (route) => route.fulfill({ body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) =>
    route.fulfill({ json: watcherStatus(route.request().url()) }),
  );
  await page.addInitScript(
    ({ sourceType }) => {
      localStorage.setItem(
        "aerotizen.settings.v1",
        JSON.stringify({
          background: "black",
          showWeather: false,
          home: [],
          hideDisconnectedHdmi: false,
        }),
      );
      const tv = (window.inputTest = { connected: true, calls: [] });
      window.tizen = {
        application: { getAppsInfo: (done) => done([]) },
        systeminfo: {
          getPropertyValue(name, done, fail) {
            if (name !== "VIDEOSOURCE") return fail?.();
            const port = { type: sourceType, number: 1 };
            done({ connected: tv.connected ? [port] : [], disconnected: tv.connected ? [] : [port] });
          },
          addPropertyValueChangeListener(name, callback) {
            if (name === "VIDEOSOURCE") tv.changed = callback;
            return 1;
          },
          removePropertyValueChangeListener() {
            delete tv.changed;
          },
        },
        tvwindow: {
          getSource: () => ({ type: "HDMI", number: 1 }),
          setSource(source, done) {
            tv.calls.push("setSource");
            done();
          },
          show(done) {
            tv.calls.push("show");
            done();
          },
          hide(done) {
            tv.calls.push("hide");
            done?.();
          },
        },
      };
    },
    { sourceType },
  );
  await page.goto("/");
  await expect(page).toHaveTitle("aerotizen");
  if (sourceType === "HDMI") await expect(page.getByRole("region", { name: "Now Playing" })).toBeVisible();
}
const exitKey = "ESC";
test(`remote ${exitKey} exits embedded Live TV fallback and restores Home control`, async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mockInput(page, { sourceType: "TV" });
  const tile = page.getByRole("button", { name: "Live TV", exact: true });
  await expect(tile).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("body")).toHaveClass(/\btv\b/);
  await page.evaluate((name) => {
    const code = AeroTizen.config.KEY[name];
    document.dispatchEvent(new KeyboardEvent("keydown", { keyCode: code, bubbles: true, cancelable: true }));
  }, exitKey);
  await expect.poll(() => page.evaluate(() => AeroTizen.inputs.getSnapshot().playback)).toBe("idle");
  await page.evaluate((name) => {
    const code = AeroTizen.config.KEY[name];
    document.dispatchEvent(new KeyboardEvent("keyup", { keyCode: code, bubbles: true }));
  }, exitKey);
  await expect(page.locator("body")).not.toHaveClass(/\btv\b/);
  await expect(tile).toBeVisible();
  await expect(tile).toHaveAttribute("data-focused", "true");
  expect(await page.evaluate(() => window.inputTest.calls)).toEqual(["setSource", "show", "hide"]);
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#home-tab")).toBeFocused();
  expect(errors).toEqual([]);
});
test("unplug clears ACTIVE and a stale visible tile cannot open a black input", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mockInput(page);
  // Miss the firmware event; selection must refresh the old tile itself.
  const tile = page.getByRole("region", { name: "Now Playing" }).getByRole("button", { name: /HDMI 1/ });
  // Model a disconnect immediately before activation, before the next polling tick can remove the tile.
  await tile.evaluate((element) => {
    window.inputTest.calls.length = 0;
    window.inputTest.connected = false;
    element.click();
  });
  await expect(page.locator("[data-input-card]")).toHaveAttribute("data-status", "empty");
  await expect(page.locator("#toast")).toHaveText("Could not show HDMI 1");
  await expect(page.locator("body")).not.toHaveClass(/\btv\b/);
  expect(await page.evaluate(() => window.inputTest.calls.filter((call) => call !== "hide"))).toEqual([]);
  await page.locator("#gear").click();
  await expect(page.locator("#editor")).toBeVisible();
  expect(errors).toEqual([]);
});

// A TV with two devices, which reports the input that was last selected.
async function mockTwoInputs(page, settings) {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.route("https://**/*", (route) => route.fulfill({ body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) =>
    route.fulfill({ json: watcherStatus(route.request().url()) }),
  );
  await page.addInitScript((settings) => {
    localStorage.setItem(
      "aerotizen.settings.v1",
      JSON.stringify({ background: "black", showWeather: false, home: ["demo0"], ...settings }),
    );
    const ports = [1, 2].map((number) => ({ type: "HDMI", number }));
    const tv = (window.tvTest = { source: 1, picture: null });
    window.tizen = {
      systeminfo: {
        getPropertyValue: (name, done, fail) =>
          name === "VIDEOSOURCE" ? done({ connected: ports, disconnected: [] }) : fail?.(),
      },
      tvwindow: {
        getSource: () => ports[tv.source - 1],
        setSource(source, done) {
          tv.source = source.number;
          done();
        },
        show(done, failed, rectangle) {
          tv.picture = rectangle.map((value) => parseInt(value, 10));
          done();
        },
        hide(done) {
          tv.picture = null;
          done?.();
        },
      },
    };
  }, settings);
  await page.goto("/");
}
const readTv = (page) => page.evaluate(() => window.tvTest);

test("the picture stays in its tile beside Settings until the panel covers it", async ({ page }) => {
  await mockTwoInputs(page, { livePreviewSize: "large", homeCardColumns: 5 });
  const readPicture = async () => (await readTv(page)).picture;
  await expect.poll(async () => (await readPicture())?.slice(2)).toEqual([640, 360]);
  const place = await readPicture();
  await page.locator("#gear").click();
  await expect(page.locator("#editor")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await readPicture()).toEqual(place);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-settings-drawer='main']")).toBeVisible();
  await expect.poll(readPicture).toBeNull();
  await page.evaluate(() => AeroTizen.settingsUi.close());
  await expect.poll(readPicture).toEqual(place);
  await page.evaluate(() => AeroTizen.settings.update({ livePreview: "off" }));
  await expect(page.locator("[data-live-screen]")).toHaveCount(0);
  await expect(page.locator("[data-input-card]")).toHaveCount(2);
  await expect.poll(readPicture).toBeNull();
});

test("the picture leaves with its tile instead of covering the rows, and returns with it", async ({ page }) => {
  const home = Array.from({ length: 12 }, (_, index) => `demo${index}`);
  await mockTwoInputs(page, { home, homeCardColumns: 3 });
  const readPicture = async () => (await readTv(page)).picture;
  await expect.poll(readPicture).not.toBeNull();
  const place = await readPicture();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("[data-live-screen]")).not.toBeInViewport({ ratio: 1 });
  await expect.poll(readPicture).toBeNull();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect.poll(readPicture).toEqual(place);
});

test("with a tile for each input, the picture and the TV's input follow the focus", async ({ page }) => {
  await mockTwoInputs(page, { livePreview: "each" });
  const tiles = page.locator("[data-now-playing]");
  await expect(tiles).toHaveCount(2);
  await expect(page.locator("[data-input-card]")).toHaveCount(0);
  const expectPictureIn = (index) =>
    expect(async () => {
      const box = await tiles.nth(index).locator("[data-live-screen]").boundingBox();
      expect((await readTv(page)).picture?.[0]).toBe(Math.round(box.x));
    }).toPass({ timeout: 5000 });
  await expectPictureIn(0);
  await page.keyboard.press("ArrowUp");
  await expect(tiles.nth(0)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(tiles.nth(1)).toBeFocused();
  await expectPictureIn(1);
  expect((await readTv(page)).source).toBe(2);
  // Leaving the row keeps the picture where it is.
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('#grid > [data-id="demo0"]')).toBeFocused();
  await expect(tiles.nth(1)).toHaveAttribute("title", /Now Playing/);
  await expectPictureIn(1);
});

test("Cinema shows the picture beside its greeting while the apps are in focus", async ({ page }) => {
  await mockTwoInputs(page, { homeLayout: "cinema" });
  await expect(page.locator('#grid > [data-id="demo0"]')).toBeFocused();
  await expect(page.locator("[data-home-greeting]")).toBeInViewport();
  await expect(async () => {
    const box = await page.locator("[data-live-screen]").boundingBox();
    expect((await readTv(page)).picture).toEqual([box.x, box.y, box.width, box.height].map(Math.round));
  }).toPass({ timeout: 5000 });
});
