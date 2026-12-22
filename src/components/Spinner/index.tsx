import styles from "./index.module.scss";

type SpinnerProps = {
  // sm 20px, md 24px, lg 36px.
  size?: "sm" | "md" | "lg";
  // "light" and "brand" sit on a light background, "dark" on a dark one.
  tone?: "light" | "brand" | "dark";
  label?: string;
  className?: string;
};

// A spinning ring (RN ActivityIndicator). Layout is left to the caller.
export const Spinner = ({
  size = "md",
  tone = "light",
  label = "불러오는 중",
  className,
}: SpinnerProps) => (
  <span
    role="status"
    className={[styles.spinner, styles[size], styles[tone], className]
      .filter(Boolean)
      .join(" ")}
  >
    <span className="sr-only">{label}</span>
  </span>
);
