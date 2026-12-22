import type {CSSProperties} from "react";

import type {CommentItem as CommentData, CommentOwner} from "@/api/comment";
import {IconComment, IconMenu, IconShine} from "@/assets/icons";
import {Avatar} from "@/components/Avatar";
import {formatCount, timeAgo} from "@/utils";

import styles from "./CommentItem.module.scss";

export type SheetComment = CommentData & {commentId: string};

export const getCommentOwnerId = (owner?: CommentOwner | null) =>
  owner?.id ?? owner?._id ?? "";

export const getCommentOwnerName = (owner?: CommentOwner | null) =>
  owner?.username?.trim() || "알 수 없음";

const getCommentTime = (value?: string) =>
  value && !Number.isNaN(Date.parse(value)) ? timeAgo(value) : "방금 전";

// A reply starts with "@name"; that part is drawn muted.
const splitMention = (value: string) => {
  const match = value.match(/^(@[^\s]+)(.*)$/s);
  return match
    ? {mention: match[1], body: match[2]}
    : {mention: "", body: value};
};

type CommentItemProps = {
  comment: SheetComment;
  myUserId?: string;
  isAuthor: boolean;
  isShined: boolean;
  shineCount: number;
  onReply: () => void;
  onMenu: () => void;
  onProfile: () => void;
  onShine: () => void;
};

export const CommentItem = ({
  comment,
  myUserId,
  isAuthor,
  isShined,
  shineCount,
  onReply,
  onMenu,
  onProfile,
  onShine,
}: CommentItemProps) => {
  const ownerId = getCommentOwnerId(comment.owner);
  const isProfilePressable =
    !comment.isDeleted && !!ownerId && ownerId !== myUserId;
  const isReplyEnabled = comment.depth < 2 && !comment.isDeleted;
  const {mention, body} = splitMention(comment.content);

  return (
    <article
      className={styles.comment}
      style={{"--depth": comment.depth} as CSSProperties}
    >
      <div className={styles.headerRow}>
        <button
          type="button"
          className={styles.profile}
          disabled={!isProfilePressable}
          onClick={onProfile}
        >
          <Avatar src={comment.owner?.profileImage} size={28} />
          <span className={styles.meta}>
            <span className={styles.nameRow}>
              <span className={styles.name}>
                {comment.isDeleted
                  ? "삭제된 댓글"
                  : getCommentOwnerName(comment.owner)}
              </span>
              {isAuthor && <span className={styles.authorBadge}>지은이</span>}
            </span>
            <time className={styles.time} dateTime={comment.createdAt}>
              {getCommentTime(comment.createdAt)}
            </time>
          </span>
        </button>
        {!comment.isDeleted && ownerId && (
          <button
            type="button"
            className={styles.menuButton}
            aria-label="댓글 메뉴"
            onClick={onMenu}
          >
            <IconMenu />
          </button>
        )}
      </div>

      <p className={styles.content}>
        {comment.isDeleted ? (
          "삭제된 댓글입니다."
        ) : (
          <>
            {mention && <span className={styles.mention}>{mention}</span>}
            {body}
          </>
        )}
      </p>

      {!comment.isDeleted && (
        <div className={styles.actions}>
          {isReplyEnabled ? (
            <button
              type="button"
              className={styles.actionButton}
              onClick={onReply}
            >
              <IconComment className={styles.actionIcon} aria-hidden />
              답글
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            className={
              isShined
                ? `${styles.actionButton} ${styles.shined}`
                : styles.actionButton
            }
            aria-pressed={isShined}
            onClick={onShine}
          >
            <IconShine className={styles.actionIcon} aria-hidden />
            <span className="sr-only">빛내기</span>
            {formatCount(shineCount)}
          </button>
        </div>
      )}
    </article>
  );
};
