import {Link} from "react-router";

import {
  IconLike,
  IconProfileCheckbox,
  IconProfileNoCheckbox,
} from "@/assets/icons";
import {TextCover} from "@/components";
import {formatCount} from "@/utils";

import styles from "./ScrapCard.module.scss";

export type ScrapPost = {
  id: string;
  title: string;
  date: string;
  stars: number;
  image?: string;
};

type ScrapCardProps = {
  post: ScrapPost;
  isEditMode: boolean;
  isSelected: boolean;
  onToggleSelect: (id: string) => void;
};

// A scrapped article: opens the text, or toggles selection in edit mode.
export const ScrapCard = ({
  post,
  isEditMode,
  isSelected,
  onToggleSelect,
}: ScrapCardProps) => {
  const content = (
    <>
      <TextCover image={post.image} className={styles.card}>
        <span
          className={
            isSelected ? `${styles.overlay} ${styles.selected}` : styles.overlay
          }
        />
        <span className={styles.title}>{post.title}</span>
        {isEditMode && (
          <span className={styles.check}>
            {isSelected ? <IconProfileCheckbox /> : <IconProfileNoCheckbox />}
          </span>
        )}
      </TextCover>
      <span className={styles.footer}>
        <span>{post.date}</span>
        <span className={styles.stars}>
          <IconLike className={styles.starIcon} aria-hidden />
          {formatCount(post.stars)}
        </span>
      </span>
    </>
  );

  if (!isEditMode)
    return (
      <Link to={`/viewer/${post.id}`} className={styles.item}>
        {content}
      </Link>
    );

  return (
    <button
      type="button"
      className={styles.item}
      aria-pressed={isSelected}
      onClick={() => onToggleSelect(post.id)}
    >
      {content}
    </button>
  );
};
