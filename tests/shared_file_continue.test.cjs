const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTypeScript } = require("./helpers/load_typescript.cjs");
const { translateEnglish } = require("./helpers/translate_english.cjs");
const { createSharedFileContinueWatchingProvider } = loadTypeScript(
  "launcher/src/platform/tizen/createSharedFileContinueWatchingProvider.ts",
);
const { normalizeContinueItems } = loadTypeScript("launcher/src/services/continueWatching/normalizeItems.ts");

const APP = "RyTV2025A1.RelayTV";
const PATH = "documents/RelayTV/continue-watching.json";
const KEY = "aerotizen.continue_feed";
const catalog = { continueFeedFile: (id) => (id === APP ? PATH : null) };
const plain = (value) => JSON.parse(JSON.stringify(value));
const feed = (extra = {}) => ({
  schema_version: 1,
  app_id: APP,
  records: [
    {
      app_id: APP,
      content_id: "r1a2b3c4d",
      content_title: "Episode",
      season: 1,
      episode: 2,
      duration: 3600,
      playback: 600,
      timestamp: 1_900_000_000,
      image_url: "https://images.example/p.jpg",
      payload: '{"v":1,"id":"r1a2b3c4d"}',
      ...extra,
    },
  ],
});

function harness({ text, size, resolveFails, readFails, metadata = new Map(), feedCatalog = catalog } = {}) {
  const launches = [],
    toasts = [],
    watches = [],
    resolved = [];
  const pending = [];
  const file = {
    fileSize: size ?? (text ? text.length : 0),
    readAsText(done, failed) {
      pending.push(() => (readFails ? failed() : done(text)));
    },
  };
  const runtime = {
    homewatch: { watch: (id) => watches.push(id) },
    tizen: {
      filesystem: {
        resolve(path, done, failed, mode) {
          resolved.push({ path, mode });
          if (resolveFails) failed();
          else done(file);
        },
      },
      application: {
        getAppMetaData: (id) => {
          const value = metadata.get(id);
          if (value instanceof Error) throw value;
          return value || [];
        },
        launchAppControl: (control, id, done, failed) => launches.push({ control: plain(control), id, failed }),
      },
      ApplicationControl: function (operation, uri, mime, category, data) {
        Object.assign(this, { operation, data });
      },
      ApplicationControlData: function (key, values) {
        Object.assign(this, { key, value: values });
      },
    },
    translate: translateEnglish,
    toast: (message) => toasts.push(message),
  };
  const provider = createSharedFileContinueWatchingProvider({ catalog: feedCatalog, runtime });
  const read = (id = APP) => {
    provider.discover([{ id, name: "SmoothIL" }]);
    const results = [];
    provider.read({ id, name: "SmoothIL", storeId: id, status: "" }, (error, records) =>
      results.push({ error, records }),
    );
    return results;
  };
  return { provider, read, pending, launches, toasts, watches, resolved };
}

test("only catalogued apps with a feed file are discovered, with the app ID as source ID", () => {
  const { provider } = harness();
  const sources = provider.discover([
    { id: APP, name: "Smooth IL - Live TV", iconPath: "icon.png" },
    { id: "other.app", name: "Other" },
    { id: APP, name: "Hidden", show: false },
  ]);
  assert.deepEqual(plain(sources), [
    { id: APP, name: "Smooth IL", icon: "icon.png", storeId: APP, status: "Not selected" },
  ]);
});

test("a valid feed file reads and normalizes into a card the launcher can open", () => {
  const { read, pending, resolved } = harness({ text: JSON.stringify(feed()) });
  const results = read();
  pending.shift()();
  assert.deepEqual(resolved, [{ path: PATH, mode: "r" }]);
  assert.equal(results[0].error, false);
  const [card] = normalizeContinueItems(
    { id: APP, name: "SmoothIL", storeId: APP },
    results[0].records,
    2_000_000_000_000,
  );
  assert.equal(card.title, "Episode");
  assert.equal(card.playback, 600);
  assert.equal(card.duration, 3600);
  assert.equal(card.payload, '{"v":1,"id":"r1a2b3c4d"}');
  assert.equal(card.sourceId, APP);
});

test("records for another app ID do not become cards", () => {
  const { read, pending } = harness({ text: JSON.stringify(feed({ app_id: "someone.else" })) });
  const results = read();
  pending.shift()();
  assert.deepEqual(
    normalizeContinueItems({ id: APP, name: "S", storeId: APP }, results[0].records, 2_000_000_000_000),
    [],
  );
});

for (const [name, options] of [
  ["missing file", { resolveFails: true }],
  ["empty file", { text: "", size: 0 }],
  ["oversized file", { text: "{}", size: 2_000_000 }],
  ["unreadable file", { text: "{}", readFails: true }],
  ["invalid JSON", { text: "{" }],
  ["wrong schema", { text: JSON.stringify({ schema_version: 2, records: [] }) }],
  ["records not an array", { text: JSON.stringify({ schema_version: 1, records: {} }) }],
]) {
  test(`read reports an error for a ${name}`, () => {
    const { read, pending } = harness(options);
    const results = read();
    pending.shift()?.();
    assert.equal(results.length, 1);
    assert.equal(results[0].error, true);
  });
}

test("cancel and dispose drop late file callbacks", () => {
  for (const stop of ["cancel", "dispose"]) {
    const { provider, read, pending } = harness({ text: JSON.stringify(feed()) });
    const results = read();
    provider[stop]();
    pending.shift()();
    assert.deepEqual(results, [], stop);
  }
});

test("a feed path is required to read", () => {
  const { provider } = harness();
  const results = [];
  provider.discover([{ id: "other.app", name: "O" }]);
  provider.read({ id: "other.app", name: "O", storeId: "other.app", status: "" }, (error) => results.push(error));
  assert.deepEqual(results, [true]);
});

test("open launches the app with the PAYLOAD envelope after the home watcher is armed", () => {
  const { provider, launches, watches } = harness();
  provider.open({ sourceId: APP, title: "Episode", payload: '{"v":1,"id":"r1a2b3c4d"}' });
  assert.deepEqual(watches, [APP]);
  assert.equal(launches.length, 1);
  assert.equal(launches[0].id, APP);
  assert.equal(launches[0].control.operation, "http://tizen.org/appcontrol/operation/view");
  assert.deepEqual(launches[0].control.data, [
    { key: "PAYLOAD", value: [JSON.stringify({ values: '{"v":1,"id":"r1a2b3c4d"}' })] },
  ]);
});

test("open reports a failed launch with a toast", () => {
  const { provider, launches, toasts } = harness();
  provider.open({ sourceId: APP, title: "Episode", payload: "{}" });
  launches[0].failed();
  assert.equal(toasts.length, 1);
});

const declare = (value) => new Map([["third.party", [{ key: KEY, value }]]]);
const empty = { continueFeedFile: () => null };

test("an app that declares a feed in its own metadata is discovered without a catalogue entry", () => {
  const { provider, resolved, pending } = harness({
    text: JSON.stringify(feed({ app_id: "third.party" })),
    metadata: declare("documents/Other-App/continue.json"),
    feedCatalog: empty,
  });
  const [found] = provider.discover([{ id: "third.party", name: "Other - App", iconPath: "i.png" }]);
  assert.deepEqual(plain(found), {
    id: "third.party",
    name: "Other",
    icon: "i.png",
    storeId: "third.party",
    status: "Not selected",
  });
  const results = [];
  provider.read(found, (error, records) => results.push({ error, records }));
  pending.shift()();
  assert.deepEqual(resolved, [{ path: "documents/Other-App/continue.json", mode: "r" }]);
  assert.equal(results[0].error, false);
});

for (const bad of [
  "documents/../secret.json",
  "documents/a/../b.json",
  "documents/a/b/c.json",
  "/opt/usr/media/Documents/a/b.json",
  "downloads/a/b.json",
  "wgt-private/a.json",
  "documents/a/b.txt",
  "documents//b.json",
  "documents/.hidden/b.json",
  "documents/a/b.json\n",
  "",
]) {
  test(`a declared feed path is refused: ${JSON.stringify(bad)}`, () => {
    const { provider } = harness({ metadata: declare(bad), feedCatalog: empty });
    assert.deepEqual(provider.discover([{ id: "third.party", name: "T" }]), []);
  });
}

test("a declared feed wins over the catalogue and unavailable metadata falls back to the catalogue", () => {
  const metadata = new Map([[APP, [{ key: KEY, value: "documents/Declared/feed.json" }]]]);
  const first = harness({ text: JSON.stringify(feed()), metadata });
  first.read();
  assert.equal(first.resolved[0].path, "documents/Declared/feed.json");
  const second = harness({ text: JSON.stringify(feed()), metadata: new Map([[APP, new Error("denied")]]) });
  second.read();
  assert.equal(second.resolved[0].path, PATH);
});

test("metadata with other keys or non-string values is ignored", () => {
  const metadata = new Map([
    ["third.party", [{ key: "other.key", value: "documents/a/b.json" }, { key: KEY, value: 5 }, null, "x"]],
  ]);
  const { provider } = harness({ metadata, feedCatalog: empty });
  assert.deepEqual(provider.discover([{ id: "third.party", name: "T" }]), []);
});

const source = { id: APP, name: "S", storeId: APP };
const record = (extra) => ({
  app_id: APP,
  content_id: "c1",
  content_title: "T",
  payload: "{}",
  timestamp: 1_900_000_000,
  ...extra,
});
const normalizeOne = (extra) => normalizeContinueItems(source, [record(extra)], 2_000_000_000_000)[0];
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==";

test("a card may carry a short subtitle", () => {
  assert.equal(normalizeOne({ subtitle: "  Kan 11 · 21/12 20:00  " }).subtitle, "Kan 11 · 21/12 20:00");
  assert.equal(normalizeOne({ subtitle: "x".repeat(500) }).subtitle.length, 120);
  assert.equal("subtitle" in normalizeOne({ subtitle: "   " }), false);
  assert.equal("subtitle" in normalizeOne({ subtitle: 5 }), false);
});

test("an embedded jpeg, png or webp is accepted as card art", () => {
  assert.equal(normalizeOne({ thumbnail_url: JPEG }).thumbnailImage, JPEG);
  assert.equal(normalizeOne({ image_url: JPEG.replace("jpeg", "png") }).image, JPEG.replace("jpeg", "png"));
  assert.equal(
    normalizeOne({ background_url: JPEG.replace("jpeg", "webp") }).backgroundImage,
    JPEG.replace("jpeg", "webp"),
  );
});

for (const bad of [
  "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
  "data:text/html;base64,PGgxPg==",
  "data:image/jpeg;charset=utf-8,abc",
  "data:image/jpeg;base64,not base64!",
  "data:image/jpeg;base64," + "A".repeat(60000),
  "javascript:alert(1)",
  "file:///etc/passwd",
  "//evil.example/a.png",
]) {
  test(`unsafe or oversized art is dropped: ${bad.slice(0, 40)}`, () => {
    const item = normalizeOne({ thumbnail_url: bad, image_url: bad });
    assert.equal(item.thumbnailImage, undefined);
    assert.equal(item.image, "");
  });
}

test("http and https links keep working", () => {
  assert.equal(normalizeOne({ thumbnail_url: "https://a.example/x.jpg" }).thumbnailImage, "https://a.example/x.jpg");
});
