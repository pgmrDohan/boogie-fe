import {useEffect, useRef, useState} from "react";

import {IconCamera} from "@/assets/icons";
import {CoverGrid} from "@/components/CoverGrid";

import styles from "./index.module.scss";

export type CoverOption = "single" | "grid";

const OPTIONS: {value: CoverOption; label: string}[] = [
  {value: "single", label: "대표 이미지 커버"},
  {value: "grid", label: "격자 커버"},
];

const isCoverOption = (value?: string): value is CoverOption =>
  value === "single" || value === "grid";

// API coverType: 0 = uploaded image, 1 = default (first text image), 2 = grid.
export const toCoverOption = (coverType?: number): CoverOption =>
  coverType === 2 ? "grid" : "single";

export const toApiCoverType = (option: CoverOption, hasNewImage: boolean) => {
  if (option === "grid") return 2;
  return hasNewImage ? 0 : 1;
};

type CoverOptionsProps = {
  selected: CoverOption;
  onSelect: (option: CoverOption) => void;
  // Shown in the single-image option.
  image?: string;
  // Shown in the grid option.
  gridImages: (string | undefined)[];
  onPickImage: () => void;
};

// Swipeable cover-type picker. The centered card is the selected one: tapping
// a card centers it, and swiping selects whichever card snaps to the center.
export const CoverOptions = ({
  selected,
  onSelect,
  image,
  gridImages,
  onPickImage,
}: CoverOptionsProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  const hasScrolledRef = useRef(false);
  const [failedImage, setFailedImage] = useState<string>();

  useEffect(() => {
    const item = listRef.current?.querySelector(`[data-option="${selected}"]`);
    item?.scrollIntoView({
      inline: "center",
      block: "nearest",
      // Jump on first render, animate afterwards.
      behavior: hasScrolledRef.current ? "smooth" : "instant",
    });
    hasScrolledRef.current = true;
  }, [selected]);

  // When a swipe settles, select the card that snapped to the center.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const selectCentered = () => {
      const rect = list.getBoundingClientRect();
      const centered = document
        .elementFromPoint(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
        )
        ?.closest<HTMLElement>("[data-option]")?.dataset.option;
      if (isCoverOption(centered) && centered !== selected) onSelect(centered);
    };
    list.addEventListener("scrollend", selectCentered);
    return () => list.removeEventListener("scrollend", selectCentered);
  }, [selected, onSelect]);

  const showImage = !!image && image !== failedImage;

  return (
    <div className={styles.section}>
      <ul ref={listRef} className={styles.list}>
        {OPTIONS.map(({value, label}) => (
          <li key={value} className={styles.item} data-option={value}>
            <button
              type="button"
              className={
                value === "grid"
                  ? `${styles.option} ${styles.gridOption}`
                  : styles.option
              }
              aria-label={label}
              aria-pressed={selected === value}
              onClick={() => onSelect(value)}
            >
              {value === "grid" ? (
                <CoverGrid images={gridImages} />
              ) : (
                showImage && (
                  <img
                    className={styles.image}
                    src={image}
                    alt=""
                    decoding="async"
                    onError={() => setFailedImage(image)}
                  />
                )
              )}
            </button>
            {value === "single" && (
              <button
                type="button"
                className={styles.camera}
                aria-label="커버 이미지 선택"
                onClick={onPickImage}
              >
                <IconCamera aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
