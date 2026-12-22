import {useState} from "react";
import {useNavigate} from "react-router";

import {useUpdateUserMutation, useUserInfoQuery} from "@/api/user";
import {CountGrid, Header, useDialog} from "@/components";

import styles from "./index.module.scss";

// Weekly goal picker, opened from the Home goal sheet. Starts at the saved
// goal and saves the new one.
export default function AdjustWeekly() {
  const navigate = useNavigate();
  const dialog = useDialog();
  const {data: userInfo} = useUserInfoQuery();
  const [picked, setPicked] = useState<number>();
  const count = picked ?? userInfo?.routineDays ?? 0;
  const {mutate: updateUser, isPending} = useUpdateUserMutation();

  const handleConfirm = () =>
    updateUser(
      {routineDays: count},
      {
        onSuccess: () => navigate(-1),
        onError: () =>
          void dialog.alert(
            "로그인 상태를 확인하고 다시 시도해주세요.",
            "저장 실패",
          ),
      },
    );

  return (
    <main className={styles.container}>
      <Header />
      <h1 className={styles.title}>
        {"일주일에 몇 편\n글을 쓰고 싶으신가요?"}
      </h1>
      <div className={styles.bottom}>
        <CountGrid value={count} onChange={setPicked} />
        <button
          type="button"
          className={styles.confirm}
          disabled={count === 0 || isPending}
          onClick={handleConfirm}
        >
          {isPending ? "저장 중..." : "확인"}
        </button>
      </div>
    </main>
  );
}
