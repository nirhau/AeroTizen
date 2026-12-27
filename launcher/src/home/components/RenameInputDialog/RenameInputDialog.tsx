import { useCallback, useLayoutEffect, useRef } from "preact/hooks";

import { useStoreSelector } from "../../../shared/hooks/useStore";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { useInputScope } from "../../../shared/input/useInputScope";
import { inputTileKey } from "../../state/homeTiles";
import type { HomeEnvironment } from "../../types";

import styles from "./RenameInputDialog.module.css";

const INPUT_NAME_MAX_LENGTH = 24;

export const RenameInputDialog = ({ env }: { env: HomeEnvironment }) => {
  const { t } = useTranslation();
  const renaming = useStoreSelector(env.state, (state) => state.renaming);
  const source = env.inventory.getSnapshot().inputs.find((source) => inputTileKey(source) === renaming);
  const port = source ? env.runtime.inputs.portName(source) : "";
  const field = useRef<HTMLInputElement>(null);
  const finish = useCallback(
    (name: string | null) => {
      field.current?.blur();
      env.finishRename(name);
    },
    [env],
  );
  useInputScope({
    modal: true,
    allowActionRepeats: true,
    subscribe: env.state.subscribe,
    isActive: () => env.state.getSnapshot().renaming !== null && env.state.getSnapshot().active,
    handle({ action, nativeEvent, phase }) {
      if (phase === "up" || (nativeEvent.isComposing && action !== "done")) {
        return "native";
      }
      if (action === "confirm" && nativeEvent.key !== " ") {
        finish(field.current?.value ?? null);
      } else if (action === "done") {
        finish(field.current?.value ?? null);
      } else if (action === "back" || action === "cancel") {
        finish(null);
      } else {
        return "native";
      }
      return "handled";
    },
  });
  useLayoutEffect(() => {
    const input = field.current;
    if (input) {
      input.value = env.settings.getSnapshot().inputNames[port] || "";
      input.focus();
    }
  }, [env, renaming, port]);
  if (!source) {
    return null;
  }
  return (
    <>
      <div class={styles.backdrop} data-menu-backdrop aria-hidden="true" onClick={() => finish(null)} />
      <div class={styles.dialog} role="dialog" aria-label={t("inputs.nameLabel", { port })}>
        <label class={styles.title} for="rename-input">
          {t("inputs.nameLabel", { port })}
        </label>
        <input
          id="rename-input"
          ref={field}
          class={styles.field}
          type="text"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={INPUT_NAME_MAX_LENGTH}
          placeholder={source.editName || t("inputs.addName")}
        />
      </div>
    </>
  );
};
