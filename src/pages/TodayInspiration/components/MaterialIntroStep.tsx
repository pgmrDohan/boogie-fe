import {ImageWritingMaterialBox} from "@/assets/images";

import styles from "./MaterialIntroStep.module.scss";
import {StepButton} from "./StepButton";
import {StepHeading} from "./StepHeading";

export const MaterialIntroStep = ({onNext}: {onNext: () => void}) => (
  <section className={styles.step}>
    <img
      className={styles.background}
      src={ImageWritingMaterialBox}
      alt=""
      decoding="async"
    />
    <div className={styles.content}>
      <StepHeading
        eyebrow="2025년 4월 13일 토요일"
        title={"영감글을 다 읽었어요!\n글감을 뽑아볼까요?"}
      />
    </div>
    <div className={styles.action}>
      <StepButton onClick={onNext}>영감 보러가기</StepButton>
    </div>
  </section>
);
