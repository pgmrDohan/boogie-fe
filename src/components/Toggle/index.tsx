import styles from "./index.module.scss";

type ToggleProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  label?: string;
};

export const Toggle = ({
  value,
  onValueChange,
  disabled,
  label,
}: ToggleProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={value}
    aria-label={label}
    disabled={disabled}
    className={styles.toggle}
    onClick={() => onValueChange(!value)}
  />
);
