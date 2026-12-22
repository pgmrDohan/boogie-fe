import {Link} from "react-router";

import type {TextSearchItem} from "@/api/article";
import {IconCommentSmall, IconLike} from "@/assets/icons";
import {TextCover} from "@/components";
import {useLongPress} from "@/hooks";
import {daysAgo, formatCount, formatDate, normalizeImageUrl} from "@/utils";

import styles from "./PostItem.module.scss";

type PostItemProps = {
  post: TextSearchItem;
  isGridView: boolean;
  // Only set when the text can be removed (editable catalogs).
  onLongPress?: (post: TextSearchItem) => void;
};

export const PostItem = ({post, isGridView, onLongPress}: PostItemProps) => {
  const imageUrl = normalizeImageUrl(post.image || post.owner?.profileImage);
  const longPress = useLongPress(onLongPress && (() => onLongPress(post)));
  const linkClass = onLongPress
    ? `${styles.link} ${styles.holdable}`
    : styles.link;

  if (isGridView) {
    return (
      <Link to={`/viewer/${post.id}`} className={linkClass} {...longPress}>
        <TextCover image={imageUrl} className={styles.gridCard} />
        <span className={styles.gridFooter}>
          <span>{formatDate(post.generatedDate)}</span>
          <span className={styles.gridStars}>
            <IconLike className={styles.starIcon} aria-hidden />
            {formatCount(post.shine ?? 0)}
          </span>
        </span>
      </Link>
    );
  }

  return (
    <Link
      to={`/viewer/${post.id}`}
      className={`${linkClass} ${styles.listItem}`}
      {...longPress}
    >
      <span className={styles.listText}>
        <span className={styles.listTitle}>{post.title}</span>
        <span className={styles.listSubtitle}>{post.text}</span>
        <span className={styles.listMeta}>
          <span>{daysAgo(post.generatedDate)}</span>
          <span className={styles.listMetaItem}>
            <IconLike className={styles.starIcon} aria-hidden />
            {formatCount(post.shine ?? 0)}
          </span>
          <span className={styles.listMetaItem}>
            <IconCommentSmall className={styles.commentIcon} aria-hidden />
            {formatCount(post.commentCount)}
          </span>
        </span>
      </span>
      {imageUrl && (
        <TextCover image={imageUrl} className={styles.listThumbnail} />
      )}
    </Link>
  );
};
