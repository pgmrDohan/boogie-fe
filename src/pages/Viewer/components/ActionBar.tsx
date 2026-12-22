import {IconBookmark, IconComment, IconShine} from "@/assets/icons";
import {formatCount} from "@/utils";

import styles from "./ActionBar.module.scss";

type ActionBarProps = {
  isShined: boolean;
  shineCount: number;
  isShinePending: boolean;
  onShine: () => void;
  // False shows "댓글 비허용" instead of the comment button.
  isCommentAllowed: boolean;
  commentCount?: number;
  onComment: () => void;
  onScrap: () => void;
};

// 빛내기 / 댓글 / 스크랩 bar at the bottom of the viewer.
export const ActionBar = ({
  isShined,
  shineCount,
  isShinePending,
  onShine,
  isCommentAllowed,
  commentCount,
  onComment,
  onScrap,
}: ActionBarProps) => (
  <footer className={styles.bar}>
    <div className={styles.metrics}>
      <button
        type="button"
        className={isShined ? `${styles.item} ${styles.shined}` : styles.item}
        aria-pressed={isShined}
        disabled={isShinePending}
        onClick={onShine}
      >
        <IconShine className={styles.icon} aria-hidden />
        <span className="sr-only">빛내기</span>
        {formatCount(shineCount)}
      </button>
      {isCommentAllowed ? (
        <button type="button" className={styles.item} onClick={onComment}>
          <IconComment className={styles.icon} aria-hidden />
          <span className="sr-only">댓글</span>
          {formatCount(commentCount)}
        </button>
      ) : (
        <p className={`${styles.item} ${styles.disabled}`}>
          <IconComment className={styles.icon} aria-hidden />
          댓글 비허용
        </p>
      )}
    </div>
    <button
      type="button"
      className={styles.item}
      aria-label="스크랩"
      onClick={onScrap}
    >
      <IconBookmark
        className={`${styles.icon} ${styles.bookmark}`}
        aria-hidden
      />
    </button>
  </footer>
);
