import {Link} from "react-router";

import {Avatar} from "@/components/Avatar";
import {ShineCount} from "@/components/ShineCount";
import {TextCover} from "@/components/TextCover";

import styles from "./index.module.scss";

type PostCardProps = {
  postId: string;
  image?: string;
  // Cover background color when the text has no image.
  color?: string;
  title?: string;
  author: string;
  authorImage?: string | null;
  count?: number | null;
  // Sets the card width (horizontal lists); grids leave it to the cell.
  className?: string;
};

// Cover card used by the feed grids, Home "recent posts" and the viewer's
// recommendations: a 150 × 196 cover, then the author and the 빛내기 count.
export const PostCard = ({
  postId,
  image,
  color,
  title,
  author,
  authorImage,
  count,
  className,
}: PostCardProps) => (
  <Link
    to={`/viewer/${postId}`}
    className={className ? `${styles.card} ${className}` : styles.card}
  >
    <TextCover
      image={image}
      color={color}
      alt={title ?? ""}
      className={styles.cover}
    />
    <span className={styles.footer}>
      <span className={styles.author}>
        <Avatar src={authorImage} size={20} />
        <span className={styles.name}>{author}</span>
      </span>
      <ShineCount count={count} className={styles.count} />
    </span>
  </Link>
);
