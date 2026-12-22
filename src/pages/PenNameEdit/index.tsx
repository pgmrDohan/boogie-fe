import {type FormEvent, useState} from "react";
import {useNavigate} from "react-router";

import {useUpdateUserMutation, useUserInfoQuery} from "@/api/user";
import {IconProfileClose} from "@/assets/icons";
import {Header} from "@/components";

import styles from "./index.module.scss";

const MIN_LENGTH = 2;
const MAX_LENGTH = 8;

export default function PenNameEdit() {
  const navigate = useNavigate();
  const {data: userInfo, refetch} = useUserInfoQuery();
  const updateUser = useUpdateUserMutation();
  // null until the user types: shows the saved pen name without copying it
  // into state when the query resolves.
  const [draft, setDraft] = useState<string | null>(null);

  const penName = draft ?? userInfo?.username ?? "";
  const isValid = penName.length >= MIN_LENGTH && penName.length <= MAX_LENGTH;
  const canSubmit = isValid && penName !== userInfo?.username;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    updateUser.mutate(
      {username: penName},
      {
        onSuccess: () => {
          refetch();
          navigate(-1);
        },
      },
    );
  };

  return (
    <main className={styles.page}>
      <Header title="필명" />
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.content}>
          <div className={styles.guide}>
            <p className={styles.guideTitle}>
              한글 혹은 영문으로 2~8자(공백포함)로 입력해주세요.
            </p>
            <p className={styles.guideSubtitle}>
              필명은 마지막 변경일 기준 7일 후 수정이 가능합니다.
            </p>
          </div>

          <div className={styles.field}>
            <div className={styles.inputBox}>
              <input
                className={styles.input}
                value={penName}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={MAX_LENGTH}
                placeholder="필명을 입력하세요"
                aria-label="필명"
                enterKeyHint="done"
              />
              {penName.length > 0 && (
                <button
                  type="button"
                  className={styles.clear}
                  aria-label="지우기"
                  onClick={() => setDraft("")}
                >
                  <IconProfileClose />
                </button>
              )}
            </div>
            <p className={styles.count}>
              {penName.length}/{MAX_LENGTH}
            </p>
          </div>
        </div>

        <div className={styles.footer}>
          <button
            type="submit"
            className={styles.submit}
            disabled={!canSubmit || updateUser.isPending}
          >
            완료
          </button>
        </div>
      </form>
    </main>
  );
}
