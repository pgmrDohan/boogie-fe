import {ImageTodayInspirationBox} from "@/assets/images";

import styles from "./IntroStep.module.scss";
import {StepButton} from "./StepButton";
import {StepHeading} from "./StepHeading";

export const IntroStep = ({onNext}: {onNext: () => void}) => (
  <section className={styles.step}>
    <StepHeading
      eyebrow="2025년 4월 13일 토요일"
      title={"글쓰기를 도와줄\n오늘의 영감을 보러갈까요?"}
    />
    <div className={styles.imageWrap}>
      <img
        className={styles.image}
        src={ImageTodayInspirationBox}
        alt=""
        decoding="async"
      />
    </div>
    <StepButton onClick={onNext}>영감 보러가기</StepButton>
  </section>
);
