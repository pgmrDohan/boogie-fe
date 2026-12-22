import {useState} from "react";
import {Link} from "react-router";

import {useFellowUserMutation, useUnfellowUserMutation} from "@/api/user";
import {Avatar} from "@/components";

import styles from "./FollowItem.module.scss";

export type FollowUser = {
  id: string;
  username: string;
  bio: string;
  profileImage?: string;
  isFollowing: boolean;
  hideFollowButton: boolean;
};

type FollowItemProps = {
  user: FollowUser;
  onFollow: (userId: string) => void;
  onUnfollow: (userId: string) => void;
  onRestoreFollow: (userId: string) => void;
  onRestoreToFollowing: (userId: string) => void;
};

export const FollowItem = ({
  user,
  onFollow,
  onUnfollow,
  onRestoreFollow,
  onRestoreToFollowing,
}: FollowItemProps) => {
  const fellow = useFellowUserMutation();
  const unfellow = useUnfellowUserMutation();

  // Optimistic local state that resets whenever the list says otherwise.
  const [isFollowing, setIsFollowing] = useState(user.isFollowing);
  const [listValue, setListValue] = useState(user.isFollowing);
  if (listValue !== user.isFollowing) {
    setListValue(user.isFollowing);
    setIsFollowing(user.isFollowing);
  }

  const toggleFollow = () => {
    if (!user.id) return;

    if (isFollowing) {
      setIsFollowing(false);
      onUnfollow(user.id);
      unfellow.mutate(user.id, {
        onError: () => {
          setIsFollowing(true);
          onRestoreToFollowing(user.id);
        },
      });
      return;
    }

    setIsFollowing(true);
    onFollow(user.id);
    fellow.mutate(user.id, {
      onError: () => {
        setIsFollowing(false);
        onRestoreFollow(user.id);
      },
    });
  };

  const info = (
    <>
      <Avatar src={user.profileImage} size={50} />
      <span className={styles.text}>
        <span className={styles.username}>{user.username}</span>
        <span className={styles.bio}>{user.bio}</span>
      </span>
    </>
  );

  return (
    <li className={styles.item}>
      {user.id ? (
        <Link to={`/users/${user.id}`} className={styles.info}>
          {info}
        </Link>
      ) : (
        <div className={styles.info}>{info}</div>
      )}
      {!user.hideFollowButton && (
        <button
          type="button"
          className={isFollowing ? styles.following : styles.follow}
          disabled={!user.id || fellow.isPending || unfellow.isPending}
          onClick={toggleFollow}
        >
          {isFollowing ? "펠로잉" : "펠로우"}
        </button>
      )}
    </li>
  );
};
