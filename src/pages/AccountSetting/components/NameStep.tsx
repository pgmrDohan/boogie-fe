import {useEffect, useId, useState} from "react";

import {useUserNicknameDuplicatedMutation} from "@/api/user";
import {IconXCircle} from "@/assets/icons";
import {useDebouncedValue} from "@/hooks";

import styles from "./NameStep.module.scss";
import {Step} from "./Step";

const MAX_LENGTH = 8;

type NameStepProps = {
  nickname: string;
  onChange: (nickname: string) => void;
  onNext: () => void;
};

export const NameStep = ({nickname, onChange, onNext}: NameStepProps) => {
  const inputId = useId();
  const [isDuplicated, setIsDuplicated] = useState(false);
  const {mutate: checkDuplicated} = useUserNicknameDuplicatedMutation();
  const debouncedNickname = useDebouncedValue(nickname, 300);

  useEffect(() => {
    if (debouncedNickname.length > 1) {
      checkDuplicated(
        {nickname: debouncedNickname},
        {onSuccess: setIsDuplicated},
      );
    }
  }, [debouncedNickname, checkDuplicated]);

  return (
    <Step
      title={"반가워요\n어떻게 불러드릴까요?"}
      submitLabel="다음"
      disabled={nickname.length < 2 || isDuplicated}
      onSubmit={onNext}
    >
      <div className={styles.body}>
        <label htmlFor={inputId} className={styles.label}>
          필명
        </label>
        <div className={styles.field}>
          <div className={styles.inputBox}>
            <input
              id={inputId}
              className={styles.input}
              maxLength={MAX_LENGTH}
              value={nickname}
              autoComplete="nickname"
              onChange={(event) => onChange(event.target.value)}
            />
            {nickname.length > 0 && (
              <button
                type="button"
                className={styles.clear}
                aria-label="필명 지우기"
                onClick={() => onChange("")}
              >
                <IconXCircle />
              </button>
            )}
          </div>
          <p className={styles.count} aria-live="polite">
            {nickname.length}/{MAX_LENGTH}
          </p>
        </div>
      </div>
    </Step>
  );
};
