import type {FormEvent, ReactNode} from "react";

import styles from "./Step.module.scss";

type StepProps = {
  title: string;
  description?: string;
  submitLabel: string;
  disabled?: boolean;
  onSubmit: () => void;
  children: ReactNode;
};

// One page of the setup flow: a form whose submit button sits at the bottom,
// so Enter in a field moves on just like the button does.
export const Step = ({
  title,
  description,
  submitLabel,
  disabled = false,
  onSubmit,
  children,
}: StepProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!disabled) onSubmit();
  };

  return (
    <form className={styles.step} onSubmit={handleSubmit}>
      <div className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {children}
      <button type="submit" className={styles.submit} disabled={disabled}>
        {submitLabel}
      </button>
    </form>
  );
};
