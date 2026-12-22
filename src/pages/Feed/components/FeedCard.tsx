import type {ReactNode} from "react";

import styles from "./FeedCard.module.scss";

// Two-column grid of PostCards (Recommend and Follow tabs).
export const FeedCardGrid = ({children}: {children: ReactNode}) => (
  <ul className={styles.grid}>{children}</ul>
);
