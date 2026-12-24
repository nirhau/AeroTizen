import type { ComponentChildren, VNode } from "preact";

import type { AppPresentation } from "../../../contracts/launcher";
import { useImageSequence } from "../../hooks/useImageSequence";
import { AppArtworkContent } from "../AppArtworkContent/AppArtworkContent";
import { SelectionIndicator } from "../SelectionIndicator/SelectionIndicator";

import styles from "./AppCard.module.css";

export type AppCardVariant = "home" | "favourite" | "source";

interface ControlProps {
  artworkLoaded: boolean;
  children: ComponentChildren;
  className: string;
}

interface Props {
  active?: boolean;
  children?: ComponentChildren;
  compactIcons?: boolean;
  fillIcons?: boolean;
  namePosition?: "inside" | "below";
  nameSize?: "100" | "115" | "130" | "145" | "165" | "200";
  // Draws the tile's content in place of artwork, for tiles that are not apps.
  picture?: VNode;
  presentation?: AppPresentation;
  renderControl(props: ControlProps): VNode;
  selected?: boolean;
  showName?: boolean;
  variant: AppCardVariant;
}

const NO_ARTWORK: readonly string[] = [];
const NAME_SIZE_CLASSES = {
  "100": "name100",
  "115": "name115",
  "130": "name130",
  "145": "name145",
  "165": "name165",
  "200": "name200",
} as const;

// Screens supply focus and activation. The card owns its appearance and artwork lifetime.
export const AppCard = ({
  active = false,
  children,
  compactIcons = false,
  fillIcons,
  namePosition = "inside",
  nameSize = "100",
  showName,
  picture,
  presentation,
  renderControl,
  selected,
  variant,
}: Props) => {
  // Small icons prefer the app's own icon over the catalogue's full-tile artwork.
  const sources = presentation?.artwork || NO_ARTWORK;
  const icon = compactIcons ? presentation?.appIcon : undefined;
  const artwork = useImageSequence(icon ? [icon, ...sources.filter((source) => source !== icon)] : sources, active);
  const namesBelow = namePosition === "below" && (compactIcons || !!showName);
  const content = (
    <>
      {picture}
      {!picture && presentation ? (
        <AppArtworkContent
          presentation={presentation}
          artwork={artwork}
          variant={variant}
          fillIcons={fillIcons}
          showName={showName && !namesBelow}
          compactIcons={compactIcons}
          nameBelow={namesBelow}
        />
      ) : null}
      {namesBelow && presentation && (picture || artwork.loaded) ? (
        <div class={styles.below} data-app-name>
          {presentation.title}
        </div>
      ) : null}
      {children}
      {selected ? <SelectionIndicator /> : null}
    </>
  );
  return renderControl({
    artworkLoaded: Boolean(picture) || artwork.loaded,
    className:
      styles.card +
      " " +
      (variant === "home" ? styles.home + " " + styles[NAME_SIZE_CLASSES[nameSize]] : styles.choice) +
      (namesBelow ? " " + styles.named : ""),
    children: variant === "home" ? content : <div class={styles.choiceContent}>{content}</div>,
  });
};
