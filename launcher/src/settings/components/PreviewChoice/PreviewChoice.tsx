import type { ComponentChildren } from "preact";

import type { MessageKey } from "../../../shared/i18n/catalogues";
import { useTranslation } from "../../../shared/i18n/useTranslation";
import { ChoiceOption } from "../ChoiceOption/ChoiceOption";
import { ControlGroup } from "../ControlGroup/ControlGroup";

import styles from "./PreviewChoice.module.css";

interface Props<T extends string> {
  id: string;
  label: string;
  onSelect(value: T): void;
  options: ReadonlyArray<{ readonly value: T; readonly labelKey: MessageKey; readonly drawing: ComponentChildren }>;
  value: T;
}

// A choice whose options show a small drawing of the result, so it can be judged by eye.
export const PreviewChoice = <T extends string>({ id, label, value, options, onSelect }: Props<T>) => {
  const { t } = useTranslation();
  return (
    <div class={styles.previews}>
      <ControlGroup id={id} label={label}>
        {options.map((option) => (
          <ChoiceOption
            key={option.value}
            id={id + ":" + option.value}
            selected={value === option.value}
            fill
            ariaLabel={t(option.labelKey)}
            onSelect={() => onSelect(option.value)}
          >
            <span class={styles.drawing} data-preview={option.value} aria-hidden="true">
              {option.drawing}
            </span>
            <span class={styles.caption}>{t(option.labelKey)}</span>
          </ChoiceOption>
        ))}
      </ControlGroup>
    </div>
  );
};
