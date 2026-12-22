import {BottomSheet} from "@/components/BottomSheet";

import type {ContentMenuAction, ContentSheetProps} from "./types";

import styles from "./MenuBottomsheet.module.scss";

type MenuBottomsheetProps = ContentSheetProps & {
  // Rows top to bottom. Each action decides itself whether to close the sheet
  // (e.g. by switching the screen's sheet state).
  actions: ContentMenuAction[];
};

export const MenuBottomsheet = ({
  open,
  onClose,
  actions,
}: MenuBottomsheetProps) => (
  <BottomSheet open={open} onClose={onClose} aria-label="메뉴">
    <ul className={styles.list}>
      {actions.map(({key, label, onPress, icon: Icon, destructive}) => (
        <li key={key}>
          <button
            type="button"
            className={
              destructive ? `${styles.item} ${styles.destructive}` : styles.item
            }
            onClick={onPress}
          >
            <Icon className={styles.icon} aria-hidden />
            {label}
          </button>
        </li>
      ))}
    </ul>
  </BottomSheet>
);
