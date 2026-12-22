import {TextCover} from "@/components/TextCover";
import {formatCount, formatDate} from "@/utils";

import styles from "./index.module.scss";

type TextPickCardProps = {
  title: string;
  image?: string;
  generatedDate: string;
  exposure: number;
  selected: boolean;
  onToggle: () => void;
  // Already in the target list: shown with a badge and not selectable.
  added?: boolean;
  // Drawn in the middle of the card when the text has no image.
  emptyImage?: string;
};

// Selectable text thumbnail for the "add texts" grids.
export const TextPickCard = ({
  title,
  image,
  generatedDate,
  exposure,
  selected,
  onToggle,
  added = false,
  emptyImage,
}: TextPickCardProps) => (
  <button
    type="button"
    className={styles.card}
    aria-label={title}
    aria-pressed={selected}
    disabled={added}
    onClick={onToggle}
  >
    <span className={styles.thumb}>
      {image ? (
        <TextCover image={image} className={styles.image} />
      ) : (
        emptyImage && (
          <img className={styles.emptyImage} src={emptyImage} alt="" />
        )
      )}
      {added && <span className={styles.badge}>추가됨</span>}
      <span className={styles.check} />
    </span>
    <span className={styles.footer}>
      <span className={styles.date}>{formatDate(generatedDate)}</span>
      <span className={styles.exposure}>✧ {formatCount(exposure)}</span>
    </span>
  </button>
);
