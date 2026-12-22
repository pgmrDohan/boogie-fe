import {Link} from "react-router";

import type {UserInfo} from "@/api/user";
import {
  IconSentenceCyan,
  IconSentenceGray,
  IconSentenceGreen,
  IconSentenceOrange,
  IconSentencePink,
  IconSentencePurple,
} from "@/assets/icons";
import {Avatar} from "@/components";
import {Events, track} from "@/utils";

import styles from "./ProfileSummary.module.scss";

// The default tab is still passed; profileId is left out for my own profile.
const followListUrl = (tab: "follower" | "following", profileId?: string) => {
  const params = new URLSearchParams({tab});
  if (profileId) params.set("profileId", profileId);
  return `/follows?${params}`;
};

// user.theme 1-6; anything else falls back to the gray theme.
const SENTENCE_THEMES = [
  {Icon: IconSentenceOrange, className: styles.sentence1},
  {Icon: IconSentenceGreen, className: styles.sentence2},
  {Icon: IconSentencePurple, className: styles.sentence3},
  {Icon: IconSentencePink, className: styles.sentence4},
  {Icon: IconSentenceCyan, className: styles.sentence5},
  {Icon: IconSentenceGray, className: styles.sentence6},
];

type ProfileSummaryProps = {
  user?: UserInfo;
  // Set when viewing someone else's profile.
  otherId?: string;
  isFollowing: boolean;
  isFollowPending: boolean;
  onToggleFollow: () => void;
};

export const ProfileSummary = ({
  user,
  otherId,
  isFollowing,
  isFollowPending,
  onToggleFollow,
}: ProfileSummaryProps) => {
  const theme = SENTENCE_THEMES[(user?.theme ?? 6) - 1] ?? SENTENCE_THEMES[5];
  const SentenceIcon = theme.Icon;

  return (
    <section className={styles.summary}>
      <Avatar src={user?.profileImage} size={72} />

      <div className={styles.info}>
        <div className={styles.identity}>
          <div className={styles.nameRow}>
            <h1 className={styles.name}>{user?.username}</h1>
            {otherId ? (
              <button
                type="button"
                className={isFollowing ? styles.following : styles.follow}
                disabled={isFollowPending}
                onClick={onToggleFollow}
              >
                {isFollowing ? "펠로잉" : "펠로우"}
              </button>
            ) : (
              <Link
                to="/profile/edit"
                className={styles.edit}
                onClick={() => track(Events.PROFILE_EDIT_PRESSED)}
              >
                프로필 수정
              </Link>
            )}
          </div>

          <div className={styles.counts}>
            <Link
              to={followListUrl("follower", otherId)}
              className={styles.count}
            >
              <strong>{user?.fellowerCount}</strong>펠로워
            </Link>
            <span className={styles.divider} aria-hidden />
            <Link
              to={followListUrl("following", otherId)}
              className={styles.count}
            >
              <strong>{user?.fellowingCount}</strong>펠로잉
            </Link>
          </div>
        </div>

        <p className={`${styles.sentence} ${theme.className}`}>
          <SentenceIcon className={styles.sentenceIcon} aria-hidden />
          {user?.description || "나의 문장을 설정해주세요."}
        </p>
      </div>
    </section>
  );
};
