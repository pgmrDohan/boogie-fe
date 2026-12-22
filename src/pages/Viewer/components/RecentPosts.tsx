import {Link} from "react-router";

import {IconComment} from "@/assets/icons";
import {ShineCount, TextCover} from "@/components";

import styles from "./RecentPosts.module.scss";

export type RecentPost = {
  id: string;
  title: string;
  timeAgo: string;
  stars: number;
  comments: number;
  imageUrl?: string;
};

type RecentPostsProps = {title: string; posts: RecentPost[]};

// The author's latest texts in the same catalog.
export const RecentPosts = ({title, posts}: RecentPostsProps) => (
  <section className={styles.section}>
    <h2 className={styles.title}>{title}</h2>
    <ul className={styles.list}>
      {posts.map((post) => (
        <li key={post.id}>
          <Link to={`/viewer/${post.id}`} className={styles.item}>
            <span className={styles.text}>
              <span className={styles.postTitle}>{post.title}</span>
              <span className={styles.meta}>
                <span>{post.timeAgo}</span>
                <ShineCount count={post.stars} size="meta" />
                <span className={styles.metaItem}>
                  <IconComment className={styles.metaIcon} aria-hidden />
                  {post.comments}
                </span>
              </span>
            </span>
            {post.imageUrl && (
              <TextCover image={post.imageUrl} className={styles.image} />
            )}
          </Link>
        </li>
      ))}
    </ul>
  </section>
);
