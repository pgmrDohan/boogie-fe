import {useState} from "react";
import {Link} from "react-router";

import {
  type BlockedUserInfo,
  useBlocksQuery,
  useBlockUserMutation,
  useUnblockUserMutation,
} from "@/api/user";
import {Avatar, Header, useDialog} from "@/components";

import styles from "./index.module.scss";

// Users stay listed after unblocking so they can be blocked again from here.
export default function BlockedUsers() {
  const dialog = useDialog();
  const {data: blockedUsers} = useBlocksQuery();
  const {mutate: unblockUser} = useUnblockUserMutation();
  const {mutate: blockUser} = useBlockUserMutation();
  const [pendingId, setPendingId] = useState<string | null>(null);
  // Block state changed on this screen; everyone else is still blocked.
  const [blockedById, setBlockedById] = useState<Record<string, boolean>>({});

  const handleAction = (user: BlockedUserInfo) => {
    const isBlocked = blockedById[user.id] ?? true;
    const mutate = isBlocked ? unblockUser : blockUser;
    setPendingId(user.id);
    mutate(user.id, {
      onSuccess: (data) => {
        setBlockedById((prev) => ({...prev, [user.id]: !isBlocked}));
        void dialog.alert(data.message, isBlocked ? "차단 해제" : "차단");
      },
      onError: () =>
        void dialog.alert(
          isBlocked
            ? "차단 해제 중 문제가 발생했습니다."
            : "차단 중 문제가 발생했습니다.",
          "오류",
        ),
      onSettled: () => setPendingId(null),
    });
  };

  return (
    <main className={styles.container}>
      <Header title="차단된 사용자" />
      {blockedUsers?.length === 0 ? (
        <p className={styles.empty}>차단된 사용자가 없습니다</p>
      ) : (
        <ul>
          {blockedUsers?.map((user) => {
            const isBlocked = blockedById[user.id] ?? true;
            const isPending = pendingId === user.id;
            return (
              <li key={user.id} className={styles.item}>
                <Link to={`/users/${user.id}`} className={styles.user}>
                  <Avatar src={user.profileImage} size={50} />
                  <span className={styles.text}>
                    <span className={styles.username}>{user.username}</span>
                    <span className={styles.description}>
                      작성 글 {user.writtenTextCount}개
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  className={isBlocked ? styles.unblock : styles.block}
                  disabled={isPending}
                  onClick={() => handleAction(user)}
                >
                  {isPending
                    ? "처리중..."
                    : isBlocked
                      ? "차단해제"
                      : "차단하기"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
