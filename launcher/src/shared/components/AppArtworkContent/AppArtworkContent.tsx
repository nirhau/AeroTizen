import { useMemo } from "preact/hooks";

import type { AppPresentation } from "../../../contracts/launcher";
import { iconMaxPx } from "../../apps/appArtwork";
import { iconBackdropStyle, readIconBackdrop } from "../../apps/iconBackdrop";
import { iconBackdropCache } from "../../apps/iconBackdropCache";
import type { useImageSequence } from "../../hooks/useImageSequence";
import type { AppFallbackVariant } from "../AppFallback/AppFallback";
import { AppFallback } from "../AppFallback/AppFallback";

import styles from "./AppArtworkContent.module.css";

// Match the size of Samsung's full-size square artwork.
const MIN_TILE_ARTWORK_SIZE_PX = 304;
// Some apps ship a TV banner, which already shows their name, instead of a square icon.
const MAX_BANNER_ASPECT_RATIO = 16 / 9;

export const AppArtworkContent = ({
  presentation,
  artwork,
  variant = "home",
  fillIcons = false,
  showName = false,
  compactIcons = false,
  nameBelow = false,
}: {
  presentation: AppPresentation;
  artwork: ReturnType<typeof useImageSequence>;
  variant?: AppFallbackVariant;
  // Only Home tiles opt in. Pickers keep compact icons so their names stay visible.
  fillIcons?: boolean;
  showName?: boolean;
  // Draws whatever artwork loaded as a small icon, not only package icons.
  compactIcons?: boolean;
  nameBelow?: boolean;
}) => {
  const { size } = artwork;
  const packageIcon = artwork.loaded && !!presentation.appIcon && artwork.src === presentation.appIcon;
  const large = size !== null && Math.min(size.widthPx, size.heightPx) >= MIN_TILE_ARTWORK_SIZE_PX;
  const banner =
    packageIcon &&
    large &&
    (variant !== "home" || fillIcons) &&
    size.widthPx > size.heightPx &&
    size.widthPx <= Math.ceil(size.heightPx * MAX_BANNER_ASPECT_RATIO);
  const image = artwork.ref.current;
  const width = image ? image.naturalWidth : 0;
  const height = image ? image.naturalHeight : 0;
  // A package icon is shown whole at its sharpest size, on a tile that continues its colours.
  const fitted = fillIcons && !banner && packageIcon && width > 0 && height > 0;
  const useSquare = variant !== "home" && !fillIcons && large && size.widthPx === size.heightPx;
  const compact = compactIcons ? artwork.loaded : packageIcon && !banner && !fitted && !useSquare;
  const overlayName = showName && artwork.loaded && !compact;
  const backdrop = useMemo(() => {
    if (!fitted || !image || !artwork.src) {
      return null;
    }
    let decision = iconBackdropCache.get(artwork.src, width, height);
    if (decision === undefined) {
      decision = readIconBackdrop(image);
      if (decision !== undefined) {
        iconBackdropCache.set(artwork.src, width, height, decision);
      }
    }
    return decision ? iconBackdropStyle(decision) : null;
  }, [fitted, image, artwork.src, width, height]);
  let kind = "artwork";
  if (compact) {
    kind = "icon";
  } else if (fitted) {
    kind = "fit";
  }
  const style: Record<string, string> = {};
  if (fitted) {
    style["--app-icon-max"] = iconMaxPx(width, height) + "px";
  }
  if (backdrop) {
    style.background = backdrop.background;
  }
  return (
    <div
      class={
        styles.content +
        " " +
        styles[variant] +
        (compact ? " " + styles.compact : "") +
        (compact && nameBelow ? " " + styles.alone : "") +
        (fitted ? " " + styles.fit : "")
      }
      data-app-artwork-kind={kind}
      data-app-tone={backdrop ? backdrop.tone : undefined}
      style={fitted ? style : undefined}
    >
      {banner && (
        <div data-app-artwork-backdrop>
          <div class={styles.edge}>
            <img class={styles.topEdge} alt="" src={artwork.src} />
          </div>
          <div class={styles.edge + " " + styles.lower}>
            <img class={styles.bottomEdge} alt="" src={artwork.src} />
          </div>
        </div>
      )}
      {artwork.src ? (
        <img
          key={artwork.src}
          ref={artwork.ref}
          class={styles.image + (compact ? " " + styles.icon : "")}
          data-app-artwork
          alt=""
          src={artwork.src}
          hidden={!artwork.loaded}
          style={{ display: artwork.loaded ? undefined : "none" }}
          onLoad={artwork.onLoad}
          onError={artwork.onError}
        />
      ) : null}
      {overlayName ? (
        <div class={styles.name} data-app-name>
          {presentation.title}
        </div>
      ) : null}
      <AppFallback
        title={presentation.title}
        hidden={artwork.loaded && (!compact || nameBelow)}
        variant={variant}
        compact={compact}
      />
    </div>
  );
};
