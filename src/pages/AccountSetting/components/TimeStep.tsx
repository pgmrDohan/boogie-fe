import {useState} from "react";

import {Step} from "./Step";
import styles from "./TimeStep.module.scss";

type TimeStepProps = {
  // "HH:mm"
  time: string;
  onChange: (time: string) => void;
  onNext: () => void;
};

export const TimeStep = ({time, onChange, onNext}: TimeStepProps) => {
  // As in the app, the user has to pick a time before moving on.
  const [isTouched, setIsTouched] = useState(false);

  return (
    <Step
      title={"몰입해서 글을 쓸 수 있는\n시간은 언제인가요?"}
      description="선택한 시간에 글쓰기 알림이 갈 예정이에요."
      submitLabel="다음"
      disabled={!isTouched || !time}
      onSubmit={onNext}
    >
      <div className={styles.body}>
        <input
          type="time"
          className={styles.time}
          aria-label="글쓰기 알림 시간"
          value={time}
          onChange={(event) => {
            onChange(event.target.value);
            setIsTouched(true);
          }}
        />
      </div>
    </Step>
  );
};
