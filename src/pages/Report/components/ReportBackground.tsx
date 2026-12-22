import {useId} from "react";

import styles from "./ReportBackground.module.scss";

// Two overlapping warm waves behind the report hero. Stop colors come from
// tokens in the module SCSS.
export const ReportBackground = () => {
  const id = useId();
  const back = `${id}-back`;
  const front = `${id}-front`;

  return (
    <svg
      className={styles.background}
      viewBox="0 0 390 340"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient
          id={back}
          x1="211.99"
          y1="-38.0034"
          x2="238.137"
          y2="349.053"
          gradientUnits="userSpaceOnUse"
        >
          <stop className={styles.warm} />
          <stop offset="1" className={styles.cream} />
        </linearGradient>
        <linearGradient
          id={front}
          x1="201.5"
          y1="-71"
          x2="201.5"
          y2="316.939"
          gradientUnits="userSpaceOnUse"
        >
          <stop className={styles.light} />
          <stop offset="1" className={styles.cream} />
        </linearGradient>
      </defs>
      <path
        d="M224.464 302.431C280.25 350.781 404.665 341.374 459.9 330.627L424.007 -52.326L-7.9143 7.92262L10.2165 276.312C58.3883 264.873 168.678 254.082 224.464 302.431Z"
        fill={`url(#${back})`}
      />
      <path
        d="M212 269.502C159.6 321.502 34.8333 320.502 -21 313.502L-11 -71L424 -40V229.002C375.167 220.835 264.4 217.502 212 269.502Z"
        fill={`url(#${front})`}
      />
    </svg>
  );
};
