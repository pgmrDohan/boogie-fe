import type {ReactNode} from "react";
import {Link} from "react-router";

import {
  IconSentenceCyan,
  IconSentenceGray,
  IconSentenceGreen,
  IconSentenceOrange,
  IconSentencePink,
  IconSentencePurple,
} from "@/assets/icons";
import {Avatar} from "@/components";

import styles from "./AuthorCard.module.scss";

// Profile themes 1–6 (UserInfo.theme). Colors live in AuthorCard.module.scss.
const SENTENCE_THEMES = [
  {icon: IconSentenceOrange, className: styles.orange},
  {icon: IconSentenceGreen, className: styles.green},
  {icon: IconSentencePurple, className: styles.purple},
  {icon: IconSentencePink, className: styles.pink},
  {icon: IconSentenceCyan, className: styles.cyan},
  {icon: IconSentenceGray, className: styles.gray},
];

// Without an author id the profile links are inert, as in the app.
const ProfileLink = ({
  to,
  className,
  children,
}: {
  to?: string;
  className: string;
  children: ReactNode;
}) =>
  to ? (
    <Link to={to} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  );

type AuthorCardProps = {
  authorId: string;
  username?: string;
  profileImageUrl?: string;
  description?: string;
  theme?: number;
  followerCount?: number;
  followingCount?: number;
  // Undefined hides the follow button (own text or no author).
  isFollowing?: boolean;
  isFollowPending: boolean;
  onToggleFollow: () => void;
};

// The author block under the article.
export const AuthorCard = ({
  authorId,
  username,
  profileImageUrl,
  description,
  theme,
  followerCount,
  followingCount,
  isFollowing,
  isFollowPending,
  onToggleFollow,
}: AuthorCardProps) => {
  const sentenceTheme = SENTENCE_THEMES[(theme ?? 6) - 1] ?? SENTENCE_THEMES[5];
  const SentenceIcon = sentenceTheme.icon;
  const profileUrl = authorId ? `/users/${authorId}` : undefined;
  const followsUrl = (tab: "follower" | "following") =>
    `/follows?${new URLSearchParams({tab, profileId: authorId})}`;

  return (
    <section className={styles.card}>
      <ProfileLink to={profileUrl} className={styles.avatarLink}>
        <Avatar src={profileImageUrl} className={styles.avatar} />
        <span className="sr-only">프로필 보기</span>
      </ProfileLink>
      <div className={styles.text}>
        <div className={styles.identity}>
          <div className={styles.nameRow}>
            <ProfileLink to={profileUrl} className={styles.name}>
              {username}
            </ProfileLink>
            {isFollowing !== undefined && (
              <button
                type="button"
                className={
                  isFollowing
                    ? `${styles.follow} ${styles.following}`
                    : styles.follow
                }
                disabled={isFollowPending}
                onClick={onToggleFollow}
              >
                {isFollowing ? "펠로잉" : "펠로우"}
              </button>
            )}
          </div>
          <p className={styles.counts}>
            <Link to={followsUrl("follower")} className={styles.count}>
              <strong>{followerCount}</strong> 펠로워
            </Link>
            <Link to={followsUrl("following")} className={styles.count}>
              <strong>{followingCount}</strong> 펠로잉
            </Link>
          </p>
        </div>
        <ProfileLink
          to={profileUrl}
          className={`${styles.sentence} ${sentenceTheme.className}`}
        >
          <SentenceIcon className={styles.sentenceIcon} aria-hidden />
          {description || "나의 문장을 설정해주세요."}
        </ProfileLink>
      </div>
    </section>
  );
};
