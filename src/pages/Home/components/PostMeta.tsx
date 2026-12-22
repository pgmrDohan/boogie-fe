import dayjs from "dayjs";

import {IconComment} from "@/assets/icons";
import {ShineCount} from "@/components";
import {fromNow} from "@/utils";

import styles from "./PostMeta.module.scss";

export const relativeDate = (date?: string) =>
  date && dayjs(date).isValid() ? fromNow(date) : "오늘";

type PostMetaProps = {
  date: string;
  shine: number;
  comments: number;
  // "icon": comment icon + count. "text": "댓글 N".
  commentStyle: "icon" | "text";
};

// "3일 전 · ✦ 12 · 댓글 4" row under an article title.
export const PostMeta = ({
  date,
  shine,
  comments,
  commentStyle,
}: PostMetaProps) => (
  <p className={styles.meta}>
    <span>{relativeDate(date)}</span>
    <ShineCount count={shine} size="meta" />
    {commentStyle === "icon" ? (
      <span className={styles.stat}>
        <IconComment className={styles.icon} role="img" aria-label="댓글" />
        {comments}
      </span>
    ) : (
      <span>댓글 {comments}</span>
    )}
  </p>
);
