import styles from "./StepHeading.module.scss";

type StepHeadingProps = {eyebrow: string; title: string};

export const StepHeading = ({eyebrow, title}: StepHeadingProps) => (
  <hgroup className={styles.heading}>
    <p className={styles.eyebrow}>{eyebrow}</p>
    <h1 className={styles.title}>{title}</h1>
  </hgroup>
);
