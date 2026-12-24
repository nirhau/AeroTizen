import type { HomeLayoutId } from "../../../shared/homeLayout";

import styles from "./AppearancePreviews.module.css";
import { repeat } from "./repeat";

const CARDS = 3;
const APPS = 5;
const INPUTS = 4;

const layouts: Readonly<Record<HomeLayoutId, () => preact.JSX.Element>> = {
  standard: () => (
    <span class={styles.screen}>
      <span class={styles.row}>{repeat(APPS, styles.app)}</span>
      <span class={styles.row}>{repeat(CARDS, styles.card)}</span>
      <span class={styles.row}>{repeat(INPUTS, styles.input)}</span>
    </span>
  ),
  cinema: () => (
    <span class={styles.screen + " " + styles.cinema}>
      <span class={styles.title} />
      <span class={styles.text} />
      <span class={styles.row}>{repeat(CARDS, styles.card)}</span>
      <span class={styles.row + " " + styles.peek}>{repeat(APPS, styles.app)}</span>
    </span>
  ),
};

export const LayoutDrawing = ({ layout }: { layout: HomeLayoutId }) => layouts[layout]();
