import type { SettingsSnapshot } from "../../../contracts/preferences";
import { useTranslation } from "../../../shared/i18n/useTranslation";

import styles from "./AppearancePreviews.module.css";

// An input tile's corner, showing how its connection is marked.
export const StatusDrawing = ({ style }: { style: SettingsSnapshot["inputStatusStyle"] }) => {
  const { t } = useTranslation();
  return (
    <svg class={styles.screen} viewBox="0 0 168 95" focusable="false">
      <rect x="34" y="5" width="100" height="85" rx="8" fill="#4b5468" />
      <rect x="62" y="48" width="44" height="22" rx="4" fill="none" stroke="#fff" stroke-width="4" />
      {style === "text" ? (
        <g>
          <rect x="88" y="11" width="40" height="19" rx="9" fill="#000" opacity="0.55" />
          <text x="108" y="25" fill="#fff" font-size="13" font-weight="700" text-anchor="middle">
            {t("inputs.status.connected")}
          </text>
        </g>
      ) : null}
      {style === "lights" ? (
        <g>
          <rect x="103" y="11" width="25" height="19" rx="9" fill="#000" opacity="0.55" />
          <circle cx="115.5" cy="20.5" r="6" fill="#35d07f" />
        </g>
      ) : null}
    </svg>
  );
};
