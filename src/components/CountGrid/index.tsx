import {useId} from "react";

import styles from "./index.module.scss";

const COUNTS = [1, 2, 3, 4, 5, 6, 7];

type CountGridProps = {value: number; onChange: (count: number) => void};

// Weekly writing goal: 1–6 posts or every day, as a radio group.
export const CountGrid = ({value, onChange}: CountGridProps) => {
  const name = useId();

  return (
    <div className={styles.grid} role="radiogroup" aria-label="주간 목표">
      {COUNTS.map((count) => (
        <label key={count} className={styles.item}>
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={value === count}
            onChange={() => onChange(count)}
          />
          {count === 7 ? "매일" : `${count}편`}
        </label>
      ))}
    </div>
  );
};
