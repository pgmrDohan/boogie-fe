import {useEffect, useState} from "react";
import {Link, Navigate, useParams} from "react-router";

import {
  useFellowUserMutation,
  useUnfellowUserMutation,
  useUserInfoByIdQuery,
  useUserInfoQuery,
} from "@/api/user";
import {IconBookmark, IconSetting} from "@/assets/icons";
import {Header, Pager, Tabs} from "@/components";
import {useSession} from "@/hooks";
import {Events, track} from "@/utils";

import {CollectionsTab} from "./components/CollectionsTab";
import {PostsTab} from "./components/PostsTab";
import {ProfileSummary} from "./components/ProfileSummary";
import styles from "./index.module.scss";

const TABS = [
  {key: "all", label: "전체 글"},
  {key: "collections", label: "목록"},
] as const;

// /profile          : the signed-in user, inside the main tab layout.
// /users/:profileId : someone else (no tab bar, back button).
export default function Profile() {
  const {profileId} = useParams();
  const {userId} = useSession();
  const {data: userInfo} = useUserInfoQuery();

  // Opening your own /users/:id goes to the Profile tab instead.
  if (profileId && (profileId === userId || profileId === userInfo?.id)) {
    return <Navigate to="/profile" replace />;
  }

  // Keyed so state (tab, sort, follow) resets when moving between users.
  return <ProfileView key={profileId ?? "me"} otherId={profileId} />;
}

type ProfileViewProps = {
  // Undefined for the signed-in user's own profile.
  otherId?: string;
};

const ProfileView = ({otherId}: ProfileViewProps) => {
  const isMe = !otherId;
  const {data: userInfo} = useUserInfoQuery();
  const {data: otherInfo, refetch: refetchOther} = useUserInfoByIdQuery({
    id: otherId ?? "",
    enabled: !isMe,
  });
  const user = isMe ? userInfo : otherInfo;
  const authorId = otherId ?? userInfo?.id;

  const [tabIndex, setTabIndex] = useState(0);
  const fellow = useFellowUserMutation();
  const unfellow = useUnfellowUserMutation();
  // Set after a follow/unfollow succeeds, until the refetch agrees.
  const [followed, setFollowed] = useState<boolean>();
  const isFollowing = followed ?? otherInfo?.isCloseFriend ?? false;

  useEffect(() => {
    track(Events.SCREEN_VIEWED, {screen_name: "profile_screen"});
  }, []);

  const changeTab = (index: number) => {
    if (index === tabIndex) return;
    track(Events.PROFILE_TAB_SWITCHED, {
      from: TABS[tabIndex].key,
      to: TABS[index].key,
    });
    setTabIndex(index);
  };

  const toggleFollow = () => {
    if (!otherId) return;
    const next = !isFollowing;
    const options = {
      onSuccess: () => {
        setFollowed(next);
        refetchOther();
      },
    };
    if (isFollowing) unfellow.mutate(otherId, options);
    else fellow.mutate(otherId, options);
  };

  return (
    <main
      className={isMe ? `${styles.page} ${styles.withTabBar}` : styles.page}
    >
      {isMe ? (
        <nav className={styles.topBar} aria-label="프로필 메뉴">
          <Link
            to="/scraps"
            className={styles.topBarButton}
            aria-label="스크랩"
            onClick={() => track(Events.PROFILE_SCRAP_PRESSED)}
          >
            <IconBookmark className={styles.bookmark} />
          </Link>
          <Link
            to="/settings"
            className={styles.topBarButton}
            aria-label="설정"
            onClick={() => track(Events.PROFILE_SETTING_PRESSED)}
          >
            <IconSetting />
          </Link>
        </nav>
      ) : (
        <Header />
      )}

      <ProfileSummary
        user={user}
        otherId={otherId}
        isFollowing={isFollowing}
        isFollowPending={fellow.isPending || unfellow.isPending}
        onToggleFollow={toggleFollow}
      />

      <Tabs
        className={
          isMe ? styles.tabs : `${styles.tabs} ${styles.tabsBelowHeader}`
        }
        layout="inline"
        tabs={TABS}
        index={tabIndex}
        onIndexChange={changeTab}
      />

      <Pager index={tabIndex} onIndexChange={changeTab}>
        <PostsTab authorId={authorId} />
        <CollectionsTab authorId={authorId} otherId={otherId} />
      </Pager>
    </main>
  );
};
