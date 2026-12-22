import type {ComponentProps, ReactNode} from "react";

import styles from "./StepButton.module.scss";

type StepButtonProps = Omit<ComponentProps<"button">, "type"> & {
  variant?: "primary" | "secondary";
};

export const StepButton = ({
  variant = "primary",
  className,
  ...props
}: StepButtonProps) => (
  <button
    type="button"
    className={[styles.button, styles[variant], className]
      .filter(Boolean)
      .join(" ")}
    {...props}
  />
);

export const StepButtonRow = ({children}: {children: ReactNode}) => (
  <div className={styles.row}>{children}</div>
);
