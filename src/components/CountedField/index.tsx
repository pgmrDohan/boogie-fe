import {useId} from "react";

import styles from "./index.module.scss";

type CountedFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength: number;
  // Grows with its content instead of staying on one line.
  multiline?: boolean;
};

// Labelled text field with an underline and a "n/max" counter.
export const CountedField = ({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  multiline = false,
}: CountedFieldProps) => {
  const id = useId();
  const countId = `${id}-count`;
  const inputProps = {
    id,
    "className": styles.input,
    value,
    placeholder,
    maxLength,
    "aria-describedby": countId,
  };

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.control}>
        {multiline ? (
          <textarea
            {...inputProps}
            rows={1}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <input
            {...inputProps}
            type="text"
            onChange={(event) => onChange(event.target.value)}
          />
        )}
      </div>
      <p id={countId} className={styles.count}>
        {value.length}/{maxLength}
      </p>
    </div>
  );
};
