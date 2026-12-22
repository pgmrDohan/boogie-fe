import {CoverGrid} from "@/components/CoverGrid";
import {TextCover} from "@/components/TextCover";
import {normalizeImageUrl} from "@/utils";

import styles from "./index.module.scss";

// Scrapbook and catalog covers share this shape.
export type CoverSource = {
  coverType?: number;
  coverImage?: string | null;
  topTextCovers?: string[];
};

export type ResolvedCover =
  {kind: "grid"; images: string[]} | {kind: "single"; image?: string};

// coverType 2 is a 2x2 mosaic of the top article covers. Any other type shows
// the uploaded cover, falling back to the first article cover.
export const resolveCover = (cover?: CoverSource): ResolvedCover => {
  const mosaic = (cover?.topTextCovers ?? [])
    .map((url) => normalizeImageUrl(url))
    .filter((url): url is string => !!url)
    .slice(0, 4);

  if (cover?.coverType === 2) return {kind: "grid", images: mosaic};
  return {
    kind: "single",
    image: normalizeImageUrl(cover?.coverImage) ?? mosaic[0],
  };
};

type CoverArtProps = {
  cover?: CoverSource;
  // Sets the size and corner radius.
  className?: string;
};

// Square scrapbook/collection cover thumbnail on a grey placeholder.
export const CoverArt = ({cover, className}: CoverArtProps) => {
  const resolved = resolveCover(cover);

  const classes = [styles.art, className].filter(Boolean).join(" ");

  return resolved.kind === "grid" ? (
    <div className={classes}>
      <CoverGrid images={resolved.images} />
    </div>
  ) : (
    <TextCover image={resolved.image} className={classes} />
  );
};
