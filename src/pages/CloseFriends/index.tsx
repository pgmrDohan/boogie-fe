import {useMemo, useState} from "react";
import {useNavigate} from "react-router";

import {useFollowersQuery, useFollowingQuery} from "@/api/user";
import {IconProfileCheckbox, IconProfileNoCheckbox} from "@/assets/icons";
import {Avatar, Header} from "@/components";

import styles from "./index.module.scss";

type Friend = {
  username: string;
  bio: string;
  profileImage?: string;
  isCloseFriend: boolean;
};

export default function CloseFriends() {
  const navigate = useNavigate();
  const {data: followers} = useFollowersQuery();
  const {data: following} = useFollowingQuery();
  // Usernames whose selection differs from the server's isCloseFriend.
  const [toggled, setToggled] = useState<ReadonlySet<string>>(new Set());

  // Followers and followings, without duplicates.
  const friends = useMemo(() => {
    const byUsername = new Map<string, Friend>();
    for (const user of [...(followers ?? []), ...(following ?? [])]) {
      if (!byUsername.has(user.username)) {
        byUsername.set(user.username, {
          username: user.username,
          bio: user.description,
          profileImage: user.profileImage,
          isCloseFriend: user.isCloseFriend,
        });
      }
    }
    return [...byUsername.values()];
  }, [followers, following]);

  const hasChanges = toggled.size > 0;

  const toggle = (username: string) =>
    setToggled((prev) => {
      const next = new Set(prev);
      if (!next.delete(username)) next.add(username);
      return next;
    });

  // The app has no API for this yet; saving just goes back.
  const handleSave = () => navigate(-1);

  return (
    <main className={styles.container}>
      <Header
        title="친한 친구"
        right={
          <button
            type="button"
            className={styles.save}
            disabled={!hasChanges}
            onClick={handleSave}
          >
            저장
          </button>
        }
      />

      <p className={styles.info}>
        {
          "친구에게만 보이는 글을 작성할 수 있어요.\n친구리스트를 수정해도 알림이 전송되지 않아요."
        }
      </p>

      <ul>
        {friends.map((friend) => {
          const isSelected =
            friend.isCloseFriend !== toggled.has(friend.username);
          return (
            <li key={friend.username}>
              <label className={styles.item}>
                <Avatar src={friend.profileImage} size={50} />
                <span className={styles.text}>
                  <span className={styles.username}>{friend.username}</span>
                  <span className={styles.bio}>{friend.bio}</span>
                </span>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={isSelected}
                  onChange={() => toggle(friend.username)}
                />
                {isSelected ? (
                  <IconProfileCheckbox className={styles.check} aria-hidden />
                ) : (
                  <IconProfileNoCheckbox className={styles.check} aria-hidden />
                )}
              </label>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
