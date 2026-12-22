import {useState} from "react";

import {IconViewerFeedback, IconViewerFeedbackCoach} from "@/assets/icons";

import styles from "./FeedbackCta.module.scss";

// "여운 글 쓰러가기": invites a reader to answer the text with their own.
// One of two illustrations is picked at random per visit.
export const FeedbackCta = ({onPress}: {onPress: () => void}) => {
  const [isCoach] = useState(() => Math.random() >= 0.5);
  const Illustration = isCoach ? IconViewerFeedbackCoach : IconViewerFeedback;

  return (
    <button type="button" className={styles.cta} onClick={onPress}>
      <span className={styles.text}>
        <span className={styles.caption}>방금 읽은 글 어떠셨나요?</span>
        <span className={styles.title}>여운 글 쓰러가기</span>
      </span>
      <Illustration
        className={
          isCoach
            ? `${styles.illustration} ${styles.coach}`
            : styles.illustration
        }
        aria-hidden
      />
    </button>
  );
};
