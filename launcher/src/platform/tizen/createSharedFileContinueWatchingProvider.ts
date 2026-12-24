import type { AppRecord } from "../../contracts/apps";
import type { ContinueWatchingProvider } from "../../contracts/continueWatching";
import type { AppCatalog } from "../../shared/apps/appCatalog";
import { shortAppName } from "../../shared/apps/appNames";

import type { LauncherRuntime } from "./launcherRuntime";

const SCHEMA_VERSION = 1;
// An app opts in from its own config.xml: <tizen:metadata key="aerotizen.continue_feed" value="documents/App/feed.json"/>.
const FEED_METADATA_KEY = "aerotizen.continue_feed";
// Only a JSON file one folder deep in shared Documents; no traversal and no other roots.
const FEED_PATH = /^documents\/[A-Za-z0-9][A-Za-z0-9._-]{0,63}\/[A-Za-z0-9][A-Za-z0-9._-]{0,63}\.json$/;
const MAX_FILE_BYTES = 1_000_000;
const MAX_RECORDS = 200;
const INITIAL_STATUS = "Not selected";

interface Dependencies {
  catalog: Pick<AppCatalog, "continueFeedFile">;
  runtime: Pick<LauncherRuntime, "homewatch" | "tizen" | "toast" | "translate">;
}

const declaredFeed = (entry: unknown) =>
  !!entry &&
  typeof entry === "object" &&
  "key" in entry &&
  "value" in entry &&
  entry.key === FEED_METADATA_KEY &&
  typeof entry.value === "string" &&
  FEED_PATH.test(entry.value)
    ? entry.value
    : "";

const records = (value: unknown): unknown[] | null => {
  const list =
    value && typeof value === "object" && "schema_version" in value && value.schema_version === SCHEMA_VERSION
      ? (value as { records?: unknown }).records
      : null;
  return Array.isArray(list) ? list.slice(0, MAX_RECORDS) : null;
};

// Reads a small JSON file that an app writes to shared storage. The app opts in through its catalogue entry;
// no root helper is needed. Records use the Samsung Continue Watching shape, with app_id equal to the app ID.
export const createSharedFileContinueWatchingProvider = ({
  catalog,
  runtime,
}: Dependencies): ContinueWatchingProvider => {
  let generation = 0;
  let disposed = false;
  const feeds = new Map<string, string>();
  const feedFile = (app: AppRecord) => {
    let declared = "";
    try {
      const metadata = runtime.tizen?.application?.getAppMetaData?.(app.id);
      if (Array.isArray(metadata)) {
        declared = (metadata as unknown[]).map(declaredFeed).find(Boolean) || "";
      }
    } catch {
      /* Unavailable metadata does not establish a feed. */
    }
    // The app's own declaration wins; a catalogue entry covers apps that cannot declare one.
    return declared || catalog.continueFeedFile(app.id) || "";
  };
  return {
    discover(inventory: readonly AppRecord[]) {
      if (disposed) {
        return [];
      }
      feeds.clear();
      return inventory
        .filter((app) => {
          const file = app.show !== false ? feedFile(app) : "";
          if (file) {
            feeds.set(app.id, file);
          }
          return !!file;
        })
        .map((app) => ({
          id: app.id,
          name: shortAppName(app.name || ""),
          icon: app.iconPath || "",
          // The app ID stands in for a store ID, which a sideloaded app does not have.
          storeId: app.id,
          status: INITIAL_STATUS,
        }));
    },
    read(source, done) {
      const path = feeds.get(source.id);
      const filesystem = runtime.tizen?.filesystem;
      if (disposed || !path || !filesystem) {
        done(true);
        return;
      }
      const version = ++generation;
      const finish = (error: boolean, value?: unknown) => {
        if (!disposed && version === generation) {
          done(error, value);
        }
      };
      try {
        filesystem.resolve(
          path,
          (file) => {
            if (!(file.fileSize > 0 && file.fileSize <= MAX_FILE_BYTES)) {
              finish(true);
              return;
            }
            file.readAsText(
              (text) => {
                let list: unknown[] | null = null;
                try {
                  list = records(JSON.parse(text) as unknown);
                } catch {
                  /* A partly written or foreign file is not a feed. */
                }
                finish(!list, list || undefined);
              },
              () => finish(true),
              "UTF-8",
            );
          },
          () => finish(true),
          "r",
        );
      } catch {
        finish(true);
      }
    },
    cancel() {
      generation++;
    },
    open(item) {
      if (disposed) {
        return;
      }
      const failed = () => {
        if (!disposed) {
          runtime.toast(runtime.translate("apps.openFailed", { name: item.title }));
        }
      };
      try {
        const tizen = runtime.tizen;
        if (!tizen?.ApplicationControl || !tizen.ApplicationControlData || !tizen.application) {
          failed();
          return;
        }
        // Same PAYLOAD envelope as Samsung's feed, so one app handler serves both.
        const data = [new tizen.ApplicationControlData("PAYLOAD", [JSON.stringify({ values: item.payload })])];
        const control = new tizen.ApplicationControl(
          "http://tizen.org/appcontrol/operation/view",
          null,
          null,
          null,
          data,
        );
        const launch = () => {
          try {
            tizen.application?.launchAppControl(control, item.sourceId, null, failed);
          } catch {
            failed();
          }
        };
        if (runtime.homewatch.prepareAppLaunch) {
          runtime.homewatch.prepareAppLaunch(item.sourceId, launch, failed);
        } else {
          runtime.homewatch.watch(item.sourceId);
          launch();
        }
      } catch {
        failed();
      }
    },
    dispose() {
      disposed = true;
      generation++;
    },
  };
};
