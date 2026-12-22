import {IconShine} from "@/assets/icons";
import {formatCount} from "@/utils";

import styles from "./index.module.scss";

type ShineCountProps = {
  count?: number | null;
  // "card": 16px icon under cover cards (feed, profile grid, recommendations).
  // "meta": 18px icon in "3일 전 · ✦ 12 · 💬 4" rows next to other stats.
  size?: "card" | "meta";
  className?: string;
};

// The 빛내기 icon with its count. The text color comes from the parent; the
// icon color is --shine-icon-color (gray 600 on cards, the text color in meta
// rows), so dark surfaces can override it.
export const ShineCount = ({
  count,
  size = "card",
  className,
}: ShineCountProps) => (
  <span
    className={[styles.count, styles[size], className]
      .filter(Boolean)
      .join(" ")}
  >
    <IconShine className={styles.icon} role="img" aria-label="빛내기" />
    {formatCount(count)}
  </span>
);
