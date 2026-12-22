import type {ReactNode} from "react";
import {useNavigate} from "react-router";

import {IconBack} from "@/assets/icons";

import styles from "./index.module.scss";

type HeaderProps = {
  title?: ReactNode;
  // Defaults to a back button that goes to the previous page.
  left?: ReactNode;
  right?: ReactNode;
  onBack?: () => void;
  bordered?: boolean;
  tone?: "light" | "dark";
  // No background or border; text and icons inherit the surrounding color.
  transparent?: boolean;
  className?: string;
};

export const Header = ({
  title,
  left,
  right,
  onBack,
  bordered = false,
  tone = "light",
  transparent = false,
  className,
}: HeaderProps) => {
  const navigate = useNavigate();

  return (
    <header
      className={[
        styles.header,
        bordered && styles.bordered,
        tone === "dark" && styles.dark,
        transparent && styles.transparent,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles.side}>
        {left ?? (
          <button
            type="button"
            className={styles.iconButton}
            aria-label="뒤로 가기"
            onClick={onBack ?? (() => navigate(-1))}
          >
            <IconBack />
          </button>
        )}
      </div>
      {title !== undefined && <h1 className={styles.title}>{title}</h1>}
      <div className={`${styles.side} ${styles.right}`}>{right}</div>
    </header>
  );
};

export {styles as headerStyles};
