import styles from "./index.module.scss";

type ToastProps = {
  message: string | null;
  // "dark": viewer style. "light": Flip style (colors inverted).
  variant?: "dark" | "light";
  // "bottom" sits above the tab bar / composer; "top" below the header.
  position?: "top" | "bottom";
};

export const Toast = ({
  message,
  variant = "dark",
  position = "bottom",
}: ToastProps) => (
  <div
    className={`${styles.band} ${styles[position]}`}
    role="status"
    aria-live="polite"
  >
    {message && (
      <p className={`${styles.toast} ${styles[variant]}`}>{message}</p>
    )}
  </div>
);
