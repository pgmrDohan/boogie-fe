import {type CSSProperties, type ReactNode, useState} from "react";

import {normalizeImageUrl} from "@/utils";

import styles from "./index.module.scss";

type TextCoverProps = {
  // Raw cover image from the API; normalized here.
  image?: string | null;
  // The cover's solid background color, shown when there is no usable image.
  color?: string | null;
  alt?: string;
  // Sizes the box (it has no size of its own). `--cover-fallback` replaces the
  // neutral color shown when there is neither an image nor a color.
  className?: string;
  // Overlays such as titles or badges. Position them absolutely: the image is
  // in the normal flow and fills the box.
  children?: ReactNode;
  loading?: "lazy" | "eager";
  // Called when the image fails, after the fallback is shown.
  onError?: () => void;
};

// A text's (or scrapbook's) cover: the image, else the solid color, else a
// neutral block. A missing or broken image never shows the browser's icon.
export const TextCover = ({
  image,
  color,
  alt = "",
  className,
  children,
  loading = "lazy",
  onError,
}: TextCoverProps) => {
  const url = normalizeImageUrl(image);
  const [failedUrl, setFailedUrl] = useState<string>();
  const showImage = !!url && url !== failedUrl;

  return (
    <span
      className={[styles.cover, className].filter(Boolean).join(" ")}
      style={color ? ({"--cover-color": color} as CSSProperties) : undefined}
      role={!showImage && alt ? "img" : undefined}
      aria-label={!showImage && alt ? alt : undefined}
    >
      {showImage && (
        <img
          className={styles.image}
          src={url}
          alt={alt}
          loading={loading}
          decoding="async"
          onError={() => {
            setFailedUrl(url);
            onError?.();
          }}
        />
      )}
      {children}
    </span>
  );
};
