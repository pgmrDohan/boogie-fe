import {IconLeft, IconX} from "@/assets/icons";

import styles from "./SheetHeader.module.scss";

type SheetHeaderProps = {
  title: string;
  onBack?: () => void;
  onClose?: () => void;
};

// Centered sheet title with a back button (sub panels) or a close button.
export const SheetHeader = ({title, onBack, onClose}: SheetHeaderProps) => (
  <div className={styles.header}>
    {onBack ? (
      <button
        type="button"
        className={styles.button}
        aria-label="뒤로"
        onClick={onBack}
      >
        <IconLeft />
      </button>
    ) : (
      <span className={styles.spacer} />
    )}
    <h2 className={styles.title}>{title}</h2>
    {onClose ? (
      <button
        type="button"
        className={styles.button}
        aria-label="닫기"
        onClick={onClose}
      >
        <IconX />
      </button>
    ) : (
      <span className={styles.spacer} />
    )}
  </div>
);
