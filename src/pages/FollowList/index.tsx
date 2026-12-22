import {useState} from "react";
import {Link, useSearchParams} from "react-router";

import {
  type FollowerInfo,
  getFollowerUserId,
  useFollowersQuery,
  useFollowingQuery,
  useUserInfoByIdQuery,
  useUserInfoQuery,
} from "@/api/user";
import {IconProfileUser} from "@/assets/icons";
import {ImageSearchEmpty} from "@/assets/images";
import {Header, Pager, Tabs} from "@/components";
import {normalizeImageUrl} from "@/utils";

import {FollowItem, type FollowUser} from "./components/FollowItem";
import styles from "./index.module.scss";

const TAB_KEYS = ["follower", "following"] as const;

const addTo = (set: Set<string>, id: string) => new Set(set).add(id);
const removeFrom = (set: Set<string>, id: string) => {
  const next = new Set(set);
  next.delete(id);
  return next;
};

// /follows?tab=follower|following&profileId=…  (no profileId = my own lists)
export default function FollowList() {
  const [params] = useSearchParams();
  const profileId = params.get("profileId") || undefined;
  const isOwnList = !profileId;

  const [tabIndex, setTabIndex] = useState(
    params.get("tab") === "following" ? 1 : 0,
  );
  // My own following list is edited optimistically: unfollowed rows stay
  // visible (as "펠로우") until the page is left.
  const [unfollowedIds, setUnfollowedIds] = useState<Set<string>>(new Set());
  const [addedFollowingIds, setAddedFollowingIds] = useState<Set<string>>(
    new Set(),
  );

  const {data: followers} = useFollowersQuery({userId: profileId});
  const {data: following} = useFollowingQuery({userId: profileId});
  const {data: userInfo} = useUserInfoQuery();
  const {data: profileInfo} = useUserInfoByIdQuery({
    id: profileId ?? "",
    enabled: !!profileId,
  });
  const {data: myFollowing = []} = useFollowingQuery({enabled: !isOwnList});

  const myUserId = userInfo?.id;
  const myFollowingIds = new Set(
    myFollowing.map(getFollowerUserId).filter((id) => id.length > 0),
  );
  const owner = profileId ? profileInfo : userInfo;

  // Ids added optimistically drop out once the server list contains them.
  const pendingAddedIds = following
    ? [...addedFollowingIds].filter(
        (id) => !following.some((user) => getFollowerUserId(user) === id),
      )
    : [...addedFollowingIds];

  const followerCount = followers?.length ?? owner?.fellowerCount ?? 0;
  const baseFollowingCount = following?.length ?? owner?.fellowingCount ?? 0;
  const followingCount = isOwnList
    ? Math.max(
        0,
        baseFollowingCount - unfollowedIds.size + pendingAddedIds.length,
      )
    : baseFollowingCount;

  const toFollowUser = (
    user: FollowerInfo,
    isFollowingTab: boolean,
  ): FollowUser => {
    const id = getFollowerUserId(user);
    let isFollowing = user.isCloseFriend;
    if (isOwnList && isFollowingTab) isFollowing = !unfollowedIds.has(id);
    else if (!isOwnList) isFollowing = myFollowingIds.has(id);

    return {
      id,
      username: user.username,
      bio: user.description,
      profileImage: normalizeImageUrl(user.profileImage),
      isFollowing,
      hideFollowButton: !isOwnList && !!myUserId && id === myUserId,
    };
  };

  const handlers = {
    onFollow: (id: string) => {
      if (!isOwnList) return;
      setUnfollowedIds((prev) => removeFrom(prev, id));
      setAddedFollowingIds((prev) => addTo(prev, id));
    },
    onUnfollow: (id: string) => {
      if (!isOwnList) return;
      setAddedFollowingIds((prev) => removeFrom(prev, id));
      setUnfollowedIds((prev) => addTo(prev, id));
    },
    onRestoreFollow: (id: string) =>
      setAddedFollowingIds((prev) => removeFrom(prev, id)),
    onRestoreToFollowing: (id: string) => {
      if (!isOwnList) return;
      setUnfollowedIds((prev) => removeFrom(prev, id));
    },
  };

  const lists = [
    {
      key: TAB_KEYS[0],
      users: followers?.map((user) => toFollowUser(user, false)) ?? [],
      empty: "펠로워가 없습니다",
    },
    {
      key: TAB_KEYS[1],
      users: following?.map((user) => toFollowUser(user, true)) ?? [],
      empty: "펠로잉이 없습니다",
    },
  ];

  return (
    <main className={styles.page}>
      <Header
        right={
          <Link
            to="/settings/close-friends"
            className={styles.headerButton}
            aria-label="친한 친구"
          >
            <IconProfileUser />
          </Link>
        }
      />

      <Tabs
        className={styles.tabs}
        tabs={[
          {key: TAB_KEYS[0], label: `펠로워 ${followerCount}`},
          {key: TAB_KEYS[1], label: `펠로잉 ${followingCount}`},
        ]}
        index={tabIndex}
        onIndexChange={setTabIndex}
      />

      <Pager index={tabIndex} onIndexChange={setTabIndex}>
        {lists.map(({key, users, empty}) =>
          users.length === 0 ? (
            <div key={key} className={styles.empty}>
              <img
                className={styles.emptyImage}
                src={ImageSearchEmpty}
                alt=""
                decoding="async"
              />
              <p className={styles.emptyTitle}>{empty}</p>
              <p className={styles.emptyDescription}>
                다시 읽고 싶은 글을 스크랩 해보세요.
              </p>
            </div>
          ) : (
            <ul key={key}>
              {users.map((user) => (
                <FollowItem
                  key={user.id || user.username}
                  user={user}
                  {...handlers}
                />
              ))}
            </ul>
          ),
        )}
      </Pager>
    </main>
  );
}
