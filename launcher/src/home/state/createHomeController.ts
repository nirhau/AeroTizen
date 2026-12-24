import type { InputSource } from "../../contracts/launcher";
import { getAppGridColumns } from "../../shared/apps/appCardSizes";
import { getHomeLayout, usesHomeAppRail } from "../../shared/homeLayout";
import { createInputScope } from "../../shared/input/createInputScope";
import { getFeaturedInput } from "../../shared/inputs/featuredInput";
import { focusControl } from "../../shared/navigation/focusControl";
import { createStore } from "../../shared/state/createStore";
import { ADD_APPS_KEY } from "../homeControls";
import type { HomeEnvironment, HomeMenuChoice, HomeState, Page } from "../types";

import { getHomeTiles, getInputSlots, inputTileKey, isInputKey } from "./homeTiles";
import { revealHorizontalItem } from "./horizontalScroll";
import { createProgrammeMemory } from "./programmeMemory";

const HEADER_KEYS = ["gear", "samsung-home-shortcut", "home-tab", "apps-tab"] as const;
const CLOCK_FIRST_HEADER_KEYS = ["home-tab", "apps-tab", "gear", "samsung-home-shortcut"] as const;
// Reserve 16px for the focus outline beyond the 112px top and 80px bottom fades.
const TOP_SCROLL_CLEARANCE = 128;
const BOTTOM_SCROLL_CLEARANCE = 96;
const APPS_END_CLEARANCE = 16;
const HOME_MENU_CHOICES = [
  { action: "move", label: "home.move" },
  { action: "remove", label: "home.removeFromHome" },
] as const;
const CONTINUE_PREFIX = "continue:";
// An input cannot be removed from Home. It moves only when it shares the app row.
const INPUT_MOVE_CHOICE = { action: "move", label: "home.move" } as const;
const INPUT_PIN_CHOICE = { action: "pin", label: "home.pinInput" } as const;
const INPUT_UNPIN_CHOICE = { action: "unpin", label: "home.unpinInput" } as const;
const INPUT_RENAME_CHOICE = { action: "rename", label: "home.renameInput" } as const;
const toTileKey = (id: string) => (isInputKey(id) ? id : "app:" + id);
const CONTINUE_MENU_CHOICES = [{ action: "remove", label: "continue.removeItem" }] as const;
const APP_MENU_CHOICES = {
  add: { action: "add", label: "home.addToHome" },
  remove: { action: "remove", label: "home.removeFromHome" },
} as const;

type Rows = readonly (readonly string[])[];

// The first control under the header that is not the live input on its own row.
const getFirstKey = (rows: Rows, featured: string | null) =>
  rows
    .slice(1)
    .reduce<readonly string[]>((keys, row) => keys.concat(row), [])
    .find((key) => key !== featured);

const getSelectedKey = (rows: Rows, selected: string, started: boolean, featured: string | null) => {
  // Focus starts on the first app, not on what is already playing.
  const first = getFirstKey(rows, featured) ?? rows[1]?.[0];
  if (!started && first) {
    return first;
  }
  if (rows.some((row) => row.includes(selected))) {
    return selected;
  }
  return first || "home-tab";
};

const getScrollOffset = ({
  selected,
  rows,
  previous,
  top,
  bottom,
  origin,
  limit,
  featured,
}: {
  selected: string;
  rows: Rows;
  previous: number;
  top: number;
  bottom: number;
  origin: number;
  limit: number;
  featured: string | null;
}) => {
  if (rows[0].includes(selected) || rows[1]?.includes(selected)) {
    return 0;
  }
  // Keep the live picture on screen from the row under it, while that row fits.
  if (featured && rows[1]?.[0] === featured && rows[2]?.includes(selected) && bottom <= limit) {
    return 0;
  }
  if (bottom - previous > limit) {
    return bottom - limit;
  }
  if (top - previous < origin + TOP_SCROLL_CLEARANCE) {
    return Math.max(0, top - origin - TOP_SCROLL_CLEARANCE);
  }
  return previous;
};

const getNativeScrollAnchor = (node: HTMLElement, viewport: HTMLElement) => {
  const screen = node.closest("[data-home-screen]");
  if (screen && Math.round(screen.getBoundingClientRect().height) <= viewport.clientHeight) {
    return screen;
  }
  return node.closest("[data-home-scroll-anchor]");
};

const moveItem = (items: readonly string[], from: number, to: number, item: string) => {
  const remaining = items.filter((_, index) => index !== from);
  return [...remaining.slice(0, to), item, ...remaining.slice(to)];
};

const getVerticalColumn = ({
  rows,
  row,
  target,
  selected,
  page,
  nodes,
  getViewport,
  featured,
}: {
  rows: Rows;
  row: number;
  target: number;
  selected: string;
  page: Page;
  nodes: ReadonlyMap<string, HTMLElement>;
  getViewport(key: string): HTMLElement | null;
  featured: string | null;
}) => {
  if (target === 0) {
    return rows[0].indexOf(page === "home" ? "home-tab" : "apps-tab");
  }
  if (row === 0) {
    return 0;
  }
  const column = row === 0 ? 0 : rows[row].indexOf(selected);
  // The live tile is wider than a column, so go to whatever is actually under it.
  if (selected !== featured && !getViewport(selected) && !getViewport(rows[target][0])) {
    return column;
  }
  const from = nodes.get(selected)?.getBoundingClientRect();
  if (!from) {
    return column;
  }
  const bounds = getViewport(rows[target][0])?.getBoundingClientRect();
  const nearest = rows[target].reduce(
    (nearest, key, column) => {
      const rect = nodes.get(key)?.getBoundingClientRect();
      if (!rect || (bounds && (rect.right <= bounds.left || rect.left >= bounds.right))) {
        return nearest;
      }
      const distance = Math.abs(rect.left + rect.right - from.left - from.right);
      return distance < nearest.distance ? { column, distance } : nearest;
    },
    { column, distance: Infinity },
  );
  return nearest.column;
};

// Remote transactions publish state synchronously; Preact owns every rendered node.
// No app/service commands are reimplemented here.
export const createHomeController = (
  env: Omit<
    HomeEnvironment,
    "bridge" | "state" | "select" | "activate" | "showPage" | "choose" | "dismiss" | "menuChoices" | "finishRename"
  >,
  transaction: (action: () => void) => void,
) => {
  const { runtime, settings, inventory, nodes } = env;
  const state = createStore<HomeState>({
    page: "home",
    appsEndOffset: 0,
    scroll: 0,
    continueOffset: 0,
    selected: "",
    active: true,
    appOffset: 0,
    moving: null,
    draft: null,
    menu: null,
    renaming: null,
  });
  let timer: number | undefined;
  let enterDown = false;
  let started = false;
  let navigated = false;
  const programmeMemory = createProgrammeMemory();
  const cancelPress = () => {
    if (timer !== undefined) {
      window.clearTimeout(timer);
    }
    timer = undefined;
    enterDown = false;
  };
  const update = (patch: Partial<HomeState>) =>
    transaction(() => {
      const before = state.getSnapshot();
      if (Object.keys(patch).some((key) => before[key as keyof HomeState] !== patch[key as keyof HomeState])) {
        state.set({ ...before, ...patch });
      }
    });
  const unifiedInputs = () => settings.getSnapshot().inputsPlacement === "apps";
  const isApp = (id: string) =>
    id === runtime.config.FIREPLACE_ID || !inventory.getSnapshot().ready || Boolean(runtime.apps.byId(id));
  // Movement must address the same visible IDs as the grid, not stale saved apps.
  const homeIds = () =>
    (settings.getSnapshot().homeInitialized ? settings.getSnapshot().home : [runtime.config.FIREPLACE_ID]).filter(
      isApp,
    );
  const featuredKey = () => {
    const source = getFeaturedInput(inventory.getSnapshot().inputs);
    return source ? inputTileKey(source) : null;
  };
  // The inputs listed with the others: the live one has a row of its own.
  const listedInputKeys = () => {
    const featured = featuredKey();
    return inventory
      .getSnapshot()
      .inputs.map(inputTileKey)
      .filter((key) => key !== featured);
  };
  const homeTiles = () =>
    getHomeTiles({
      draft: state.getSnapshot().draft,
      apps: homeIds(),
      inputKeys: unifiedInputs() ? listedInputKeys() : [],
      slots: settings.getSnapshot().inputSlots,
      isApp,
    });
  const ids = () =>
    state.getSnapshot().page === "home" ? homeTiles() : inventory.getSnapshot().apps.map((app) => app.id);
  const saveTiles = (tiles: readonly string[]) =>
    settings.update({
      home: tiles.filter((id) => !isInputKey(id)),
      ...(unifiedInputs() ? { inputSlots: { ...settings.getSnapshot().inputSlots, ...getInputSlots(tiles) } } : {}),
    });
  const scrollApps = () => state.getSnapshot().page === "home" && usesHomeAppRail(settings.getSnapshot());
  const getScroller = (key: string) => {
    if (key.startsWith("continue:")) {
      return {
        track: env.continueItems.current,
        viewport: env.continueViewport.current,
        offset: "continueOffset",
      } as const;
    }
    const inAppRow = key.startsWith("app:") || (key.startsWith("input:") && unifiedInputs() && key !== featuredKey());
    if (inAppRow && scrollApps()) {
      return { track: env.appItems.current, viewport: env.appViewport.current, offset: "appOffset" } as const;
    }
    return null;
  };
  const rows = () => {
    const preferences = settings.getSnapshot();
    const { page } = state.getSnapshot();
    const columns = getAppGridColumns(preferences.homeCardColumns, page);
    const appKeys = ids().map(toTileKey);
    const all = page === "apps" ? [ADD_APPS_KEY, ...appKeys] : appKeys;
    const rowLength = scrollApps() ? Math.max(1, all.length) : columns;
    const appRows = Array.from({ length: Math.ceil(all.length / rowLength) }, (_, index) =>
      all.slice(index * rowLength, (index + 1) * rowLength),
    );
    const clockFirst = preferences.clockPosition === "start";
    const allRows: (readonly string[])[] = [clockFirst ? CLOCK_FIRST_HEADER_KEYS : HEADER_KEYS];
    if (page === "apps") {
      allRows.push(...appRows);
      if (appKeys.length) {
        allRows.push(["back-to-top"]);
      }
      return { allRows, scroll: "offset" as const };
    }
    const { items } = inventory.getSnapshot();
    const featured = featuredKey();
    if (featured) {
      allRows.push([featured]);
    }
    const listed = listedInputKeys();
    const continueRows =
      preferences.continueWatching && items.length ? [items.map((item) => "continue:" + item.key)] : [];
    const inputRows = listed.length && !unifiedInputs() ? [listed] : [];
    const layout = getHomeLayout(preferences.homeLayout);
    const sectionRows = { apps: appRows, continueWatching: continueRows, inputs: inputRows };
    for (const section of [...layout.main, ...layout.belowFold]) {
      allRows.push(...sectionRows[section]);
    }
    return { allRows, scroll: layout.scroll };
  };
  const findInput = (key: string) => inventory.getSnapshot().inputs.find((source) => inputTileKey(source) === key);
  const inputChoices = (key: string): readonly HomeMenuChoice[] => {
    const source = findInput(key);
    const pinned = settings.getSnapshot().hdmiKeepVisible[String(source?.number)] === true;
    return [
      ...(unifiedInputs() && key !== featuredKey() ? [INPUT_MOVE_CHOICE] : []),
      // Only HDMI ports can be hidden for being disconnected, so only they can be pinned.
      ...(source?.type === "HDMI" ? [pinned ? INPUT_UNPIN_CHOICE : INPUT_PIN_CHOICE] : []),
      INPUT_RENAME_CHOICE,
    ];
  };
  const setPinned = (key: string, pinned: boolean) => {
    const source = findInput(key);
    if (!source) {
      return;
    }
    settings.update({
      hdmiKeepVisible: { ...settings.getSnapshot().hdmiKeepVisible, [String(source.number)]: pinned },
    });
    runtime.toast(
      runtime.translate(pinned ? "home.inputPinned" : "home.inputUnpinned", { input: runtime.inputs.label(source) }),
    );
  };
  const focus = (withinRow = false) => {
    if (document.hidden || runtime.settingsUi?.isOpen()) {
      update({ active: false });
      return;
    }
    const pending = state.getSnapshot();
    if (pending.moving && !ids().includes(pending.moving)) {
      update({ moving: null, draft: null });
      runtime.hideToast();
      cancelPress();
    }
    if (pending.menu && !pending.menu.id.startsWith(CONTINUE_PREFIX) && !ids().includes(pending.menu.id)) {
      update({ menu: null });
      cancelPress();
    }
    if (pending.renaming && !findInput(pending.renaming)) {
      update({ renaming: null });
    }
    const { allRows: list, scroll: scrollMode } = rows();
    const old = state.getSnapshot().selected;
    // Allow a higher-priority rail to load after the initial Home render, until the user takes focus.
    const featured = featuredKey();
    const selected = getSelectedKey(list, old, started && (scrollMode !== "native" || navigated), featured);
    if (getFirstKey(list, featured)) {
      started = true;
    }
    programmeMemory.remember(selected);
    if (old !== selected) {
      cancelPress();
    }
    update({ selected, active: true });
    const node = nodes.get(selected);
    const main = env.rows.current;
    if (!node || !main || runtime.settingsUi?.isOpen()) {
      return;
    }
    if (inputScope.getPath().length === 1) {
      focusControl(node);
    }
    const scroller = getScroller(selected);
    if (scroller?.track && scroller.viewport) {
      const offset = revealHorizontalItem(
        scroller.track,
        node,
        state.getSnapshot()[scroller.offset],
        document.documentElement.dir === "rtl",
      );
      update({ [scroller.offset]: offset });
    }
    if (scrollMode === "native") {
      const viewport = env.viewport.current;
      if (viewport && !withinRow) {
        const anchor = getNativeScrollAnchor(node, viewport);
        // Align the whole screen, or its rail when the screen is taller than the viewport, so focus scaling cannot move its resting position.
        const offset = anchor
          ? viewport.scrollTop + anchor.getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom
          : 0;
        viewport.scrollTop = Math.max(0, Math.round(offset));
      }
      update({ appsEndOffset: 0, scroll: 0 });
      return;
    }
    // Home's header and first row always use the top position. Avoid style/layout reads for each horizontal move.
    if (pending.page === "home" && (list[0].includes(selected) || list[1]?.includes(selected))) {
      update({ appsEndOffset: 0, scroll: 0 });
      return;
    }
    const mainTop = main.getBoundingClientRect().top;
    const apps = inventory.getSnapshot().apps;
    const lastCardKey = apps.length ? "app:" + apps[apps.length - 1].id : ADD_APPS_KEY;
    const lastAppRow = pending.page === "apps" ? list.find((row) => row.includes(lastCardKey)) : undefined;
    const lastApp = lastAppRow && nodes.get(lastAppRow[0]);
    const grid = lastApp?.parentElement;
    // The grid edge stays fixed while the last app's focus scale animates.
    const lastRowTop = lastApp && grid ? grid.getBoundingClientRect().bottom - lastApp.offsetHeight - mainTop : 0;
    const appsEndOffset = Math.max(0, Math.round(lastRowTop - APPS_END_CLEARANCE));
    if (selected === "back-to-top" || (pending.scroll === pending.appsEndOffset && lastAppRow?.includes(selected))) {
      update({ appsEndOffset, scroll: appsEndOffset });
      return;
    }
    const rect = node.getBoundingClientRect();
    const viewportBounds = main.parentElement?.getBoundingClientRect();
    const origin = viewportBounds?.top || 0;
    const scroll = getScrollOffset({
      selected,
      rows: list,
      previous: pending.scroll,
      top: rect.top - mainTop + origin,
      bottom: rect.bottom - mainTop + origin,
      origin,
      limit: (viewportBounds?.bottom || document.documentElement.clientHeight) - BOTTOM_SCROLL_CLEARANCE,
      featured,
    });
    update({ appsEndOffset, scroll });
  };
  const select = (selected: string, withinRow = false) => {
    navigated = true;
    if (state.getSnapshot().selected !== selected) {
      cancelPress();
    }
    update({ selected });
    focus(withinRow);
  };
  const endMove = () => {
    const draft = state.getSnapshot().draft;
    if (draft) {
      saveTiles(homeTiles());
    }
    update({ moving: null, draft: null });
    runtime.hideToast();
  };
  const dismiss = () => {
    update({ menu: null });
    focus();
  };
  const showPage = (page: Page) => {
    navigated = true;
    cancelPress();
    endMove();
    update({
      page,
      appsEndOffset: 0,
      scroll: 0,
      menu: null,
      renaming: null,
      selected: page === "home" ? "home-tab" : "apps-tab",
    });
    focus();
  };
  const openInput = (source: InputSource) => {
    // The live picture leaves the screen before anything else takes it.
    runtime.nowPlaying?.release();
    runtime.inputs.show(source);
  };
  const activate = (key: string) => {
    if (key === "gear") {
      endMove();
      runtime.settingsUi?.open();
    } else if (key === "samsung-home-shortcut") {
      if (runtime.homewatch.openSamsungHome) {
        runtime.homewatch.openSamsungHome();
      } else {
        runtime.homewatch.useSamsungHome();
      }
    } else if (key === "home-tab" || key === "apps-tab") {
      showPage(key === "home-tab" ? "home" : "apps");
    } else if (key === "back-to-top") {
      select(ADD_APPS_KEY);
    } else if (key === ADD_APPS_KEY) {
      runtime.apps.openStore();
    } else if (key.startsWith("app:")) {
      const id = key.slice(4);
      const app = runtime.apps.byId(id);
      if (id === runtime.config.FIREPLACE_ID) {
        runtime.apps.playFireplace();
      } else if (app) {
        runtime.nowPlaying?.release();
        runtime.apps.launch(app);
      }
    } else if (key.startsWith("continue:")) {
      // Use the current service record; stale cards must not launch.
      const item = runtime.continueWatching.getSnapshot().items.find((item) => item.key === key.slice(9));
      if (item) {
        runtime.nowPlaying?.release();
        runtime.continueWatching.open(item);
      }
    } else {
      const source = inventory.getSnapshot().inputs.find((source) => inputTileKey(source) === key);
      if (source) {
        openInput(source);
      }
    }
  };
  const menuChoices = (): readonly HomeMenuChoice[] => {
    if (state.getSnapshot().menu?.id.startsWith(CONTINUE_PREFIX)) {
      return CONTINUE_MENU_CHOICES;
    }
    const id = state.getSnapshot().menu?.id || "";
    if (isInputKey(id)) {
      return inputChoices(id);
    }
    if (state.getSnapshot().page === "home") {
      return HOME_MENU_CHOICES;
    }
    const selected = homeIds().includes(state.getSnapshot().menu?.id || "");
    return [selected ? APP_MENU_CHOICES.remove : APP_MENU_CHOICES.add];
  };
  const choose = (index: number) => {
    const menu = state.getSnapshot().menu;
    const choice = menuChoices()[index];
    if (!menu || !choice) {
      return;
    }
    update({ menu: null });
    if (menu.id.startsWith(CONTINUE_PREFIX)) {
      const item = runtime.continueWatching
        .getSnapshot()
        .items.find((entry) => CONTINUE_PREFIX + entry.key === menu.id);
      const row = rows().allRows.find((keys) => keys.includes(menu.id));
      const at = row ? row.indexOf(menu.id) : -1;
      const neighbour = row ? (row[at + 1] ?? row[at - 1]) : undefined;
      if (item) {
        runtime.continueWatching.dismiss?.(item);
      }
      update({ selected: neighbour ?? "home-tab" });
      focus();
      return;
    }
    if (choice.action === "pin" || choice.action === "unpin") {
      setPinned(menu.id, choice.action === "pin");
      focus();
      return;
    }
    if (choice.action === "rename") {
      update({ renaming: menu.id });
      return;
    }
    if (choice.action === "move") {
      update({ moving: menu.id, draft: [...homeTiles()] });
      env.showMoveInstructions();
      focus();
      return;
    }
    const before = ids();
    const at = before.indexOf(menu.id);
    if (choice.action === "add") {
      settings.update({ home: [...homeIds(), menu.id] });
    } else if (state.getSnapshot().page === "home") {
      // Saved from the visible order, so inputs keep their neighbours.
      saveTiles(before.filter((id) => id !== menu.id));
    } else {
      settings.update({ home: homeIds().filter((id) => id !== menu.id) });
    }
    if (state.getSnapshot().page === "home") {
      const after = ids();
      const nextApp = after[Math.min(Math.max(at, 0), after.length - 1)];
      const firstInput = inventory.getSnapshot().inputs[0];
      const fallback = firstInput ? inputTileKey(firstInput) : "home-tab";
      update({ selected: nextApp ? toTileKey(nextApp) : fallback });
    }
    focus();
  };
  // A null name leaves the saved one alone; an empty name returns to the TV's own.
  const finishRename = (name: string | null) => {
    const key = state.getSnapshot().renaming;
    const source = key ? findInput(key) : undefined;
    update({ renaming: null });
    if (source && name !== null) {
      const port = runtime.inputs.portName(source);
      const { [port]: previous, ...others } = settings.getSnapshot().inputNames;
      const next = name.trim();
      if ((previous || "") !== next) {
        settings.update({ inputNames: next ? { ...others, [port]: next } : others });
      }
    }
    focus();
  };
  const K = runtime.config.KEY;
  const keydown = (code: number, event: Pick<KeyboardEvent, "preventDefault">) =>
    transaction(() => {
      const current = state.getSnapshot();
      // Rows run right to left in RTL languages, so Left moves to the next item there.
      const rtl = window.document?.documentElement.dir === "rtl";
      const delta = code === K.UP || (code === K.LEFT && !rtl) || (code === K.RIGHT && rtl) ? -1 : 1;
      if (![K.LEFT, K.RIGHT, K.UP, K.DOWN, K.BACK, K.ESC, K.ENTER].includes(code)) {
        return;
      }
      event.preventDefault();
      navigated = true;
      if (current.moving) {
        if (code === K.ENTER || code === K.BACK || code === K.ESC) {
          if (code !== K.ENTER || !enterDown) {
            enterDown = code === K.ENTER;
            endMove();
          }
          return;
        }
        if (scrollApps() && (code === K.UP || code === K.DOWN)) {
          return;
        }
        const home = [...homeTiles()];
        const from = home.indexOf(current.moving);
        const step = code === K.UP || code === K.DOWN ? settings.getSnapshot().homeCardColumns : 1;
        const to = Math.max(0, Math.min(home.length - 1, from + delta * step));
        update({ draft: moveItem(home, from, to, current.moving) });
        focus();
        return;
      }
      if (code === K.ENTER) {
        if (enterDown) {
          return;
        }
        enterDown = true;
        const selected = current.selected;
        timer = window.setTimeout(() => {
          timer = undefined;
          if (enterDown && selected.startsWith("app:")) {
            update({ menu: { id: selected.slice(4) } });
          } else if (enterDown && isInputKey(selected)) {
            update({ menu: { id: selected } });
          } else if (enterDown && selected.startsWith(CONTINUE_PREFIX)) {
            update({ menu: { id: selected } });
          }
        }, runtime.config.LONG_PRESS_MS);
        return;
      }
      if (code === K.BACK || code === K.ESC) {
        if (current.page !== "home") {
          showPage("home");
        }
        return;
      }
      const { allRows: all } = rows();
      const row = all.findIndex((items) => items.includes(current.selected));
      if (row < 0) {
        focus();
        return;
      }
      const horizontal = code === K.LEFT || code === K.RIGHT;
      const target = horizontal ? row : row + delta;
      if (target < 0 || target >= all.length) {
        return;
      }
      const column = horizontal
        ? all[row].indexOf(current.selected) + delta
        : getVerticalColumn({
            rows: all,
            row,
            target,
            selected: current.selected,
            page: current.page,
            nodes,
            getViewport: (key) => getScroller(key)?.viewport || null,
            featured: featuredKey(),
          });
      const remembered =
        !horizontal && getHomeLayout(settings.getSnapshot().homeLayout).screens
          ? programmeMemory.recall(all[target])
          : undefined;
      select(remembered ?? all[target][Math.max(0, Math.min(all[target].length - 1, column))], horizontal);
    });
  const keyup = (code: number) => {
    if (code !== K.ENTER) {
      return;
    }
    enterDown = false;
    if (timer === undefined) {
      return;
    }
    window.clearTimeout(timer);
    timer = undefined;
    if (!state.getSnapshot().menu && !state.getSnapshot().moving) {
      activate(state.getSnapshot().selected);
    }
  };
  const inputScope = createInputScope({
    onCancel: cancelPress,
    handle({ code, nativeEvent, phase }) {
      if (phase === "down") {
        keydown(code, nativeEvent);
      } else {
        keyup(code);
      }
      return "native";
    },
  });
  const bridge = {
    inputScope,
    cancelInput: cancelPress,
    render: focus,
    buildRows: focus,
    refreshApps: focus,
    focus,
    blur() {
      cancelPress();
      update({ active: false, menu: null, renaming: null });
    },
    keydown,
    keyup,
  };
  return { ...env, state, bridge, select, activate, showPage, choose, dismiss, finishRename, menuChoices };
};
