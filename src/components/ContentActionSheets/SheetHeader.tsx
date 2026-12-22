import type {ReactNode} from "react";

import {IconClose} from "@/assets/icons";

import styles from "./SheetHeader.module.scss";

type SheetHeaderProps = {
  title: ReactNode;
  onClose: () => void;
  className?: string;
};

// Centered sheet title with a close button on the right.
export const SheetHeader = ({title, onClose, className}: SheetHeaderProps) => (
  <div className={[styles.header, className].filter(Boolean).join(" ")}>
    <span aria-hidden />
    <h2 className={styles.title}>{title}</h2>
    <button
      type="button"
      className={styles.close}
      aria-label="닫기"
      onClick={onClose}
    >
      <IconClose />
    </button>
  </div>
);
