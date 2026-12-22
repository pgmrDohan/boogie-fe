import {useState} from "react";
import {Link} from "react-router";

import {
  getFollowerUserId,
  useFollowingQuery,
  useUserInfoByIdQuery,
} from "@/api/user";
import {ImageSearchEmpty} from "@/assets/images";
import {Avatar, PostCard} from "@/components";
import {useContentVisibility} from "@/hooks";
import {Events, normalizeImageUrl, track} from "@/utils";

import {FeedCardGrid} from "./FeedCard";
import styles from "./FollowPage.module.scss";

// The Follow tab: people I follow as a row of avatars, and the selected
// person's texts below.
export const FollowPage = () => {
  const isContentVisible = useContentVisibility();
  const {data: following, isLoading} = useFollowingQuery();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const profiles = (following ?? [])
    .filter((user) => isContentVisible(undefined, getFollowerUserId(user)))
    .map((user) => ({
      id: getFollowerUserId(user) || user.username,
      nickname: user.username ?? "",
      profileImage: normalizeImageUrl(user.profileImage),
    }));

  const selected =
    profiles.find((profile) => profile.id === selectedId) ?? profiles[0];

  const {data: selectedInfo} = useUserInfoByIdQuery({
    id: selected?.id ?? "",
    enabled: !!selected,
  });

  if (isLoading) return null;

  if (!selected) {
    return (
      <div className={styles.empty}>
        <img className={styles.emptyImage} src={ImageSearchEmpty} alt="" />
        <div className={styles.emptyText}>
          <p className={styles.emptyTitle}>펠로워가 없습니다</p>
          <p className={styles.emptyDescription}>
            마음에 드는 지인을 펠로우하세요
          </p>
        </div>
        <Link
          to="/search"
          className={styles.emptyButton}
          onClick={() => track(Events.FOLLOW_ADD_PRESSED)}
        >
          + 추가하기
        </Link>
      </div>
    );
  }

  const texts = (selectedInfo?.writtenTexts ?? []).filter((text) =>
    isContentVisible(text.id, selected.id),
  );

  return (
    <div className={styles.follow}>
      <ul className={styles.profiles} aria-label="펠로우">
        {profiles.map((profile) => (
          <li key={profile.id}>
            <button
              type="button"
              className={styles.profile}
              aria-pressed={profile.id === selected.id}
              onClick={() => {
                track(Events.FOLLOW_PROFILE_SELECTED, {
                  profile_id: profile.id,
                  profile_name: profile.nickname,
                });
                setSelectedId(profile.id);
              }}
            >
              <Avatar
                src={profile.profileImage}
                size={64}
                className={styles.avatar}
              />
              <span className={styles.nickname}>{profile.nickname}</span>
            </button>
          </li>
        ))}
      </ul>

      {texts.length > 0 ? (
        <FeedCardGrid>
          {texts.map((text) => (
            <li key={text.id}>
              <PostCard
                postId={text.id}
                title={text.title}
                image={normalizeImageUrl(text.image)}
                author={selected.nickname}
                authorImage={selected.profileImage}
                count={text.commentCount}
              />
            </li>
          ))}
        </FeedCardGrid>
      ) : (
        <p className={styles.noTexts}>아직 작성한 글이 없습니다</p>
      )}
    </div>
  );
};
