import {type FormEvent, useState} from "react";
import {useNavigate} from "react-router";

import {useUpdateUserMutation, useUserInfoQuery} from "@/api/user";
import {Header} from "@/components";

import styles from "./index.module.scss";

const MAX_LENGTH = 50;

export default function MySentenceEdit() {
  const navigate = useNavigate();
  const {data: userInfo, refetch} = useUserInfoQuery();
  const updateUser = useUpdateUserMutation();
  // null until the user types: shows the saved sentence without copying it
  // into state when the query resolves.
  const [draft, setDraft] = useState<string | null>(null);

  const saved = userInfo?.description ?? "";
  const sentence = draft ?? saved;
  const isValid = sentence.length > 0 && sentence.length <= MAX_LENGTH;
  const canSubmit = isValid && sentence !== saved;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    updateUser.mutate(
      {description: sentence},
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
      <Header title="나의 문장" />
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.content}>
          <p className={styles.guide}>
            회원님을 대표하는 문장이에요.{"\n"}공백 포함 1~50자 이내로
            입력해주세요.
          </p>

          <div className={styles.field}>
            <textarea
              className={styles.textarea}
              value={sentence}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={MAX_LENGTH}
              placeholder="나의 문장을 입력하세요"
              aria-label="나의 문장"
            />
            <p className={styles.count}>
              {sentence.length}/{MAX_LENGTH}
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
