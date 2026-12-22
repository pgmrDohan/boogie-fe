import {CountGrid} from "@/components";

import {Step} from "./Step";
import styles from "./WeeklyStep.module.scss";

type WeeklyStepProps = {
  count: number;
  onChange: (count: number) => void;
  onNext: () => void;
};

export const WeeklyStep = ({count, onChange, onNext}: WeeklyStepProps) => (
  <Step
    title={"일주일에 몇 편\n글을 쓰고 싶으신가요?"}
    description="주간 목표는 홈에서 언제든지 변경할 수 있어요"
    submitLabel="다음"
    disabled={count === 0}
    onSubmit={onNext}
  >
    <div className={styles.body}>
      <CountGrid value={count} onChange={onChange} />
    </div>
  </Step>
);
