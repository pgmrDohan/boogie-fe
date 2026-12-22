import styles from "./index.module.scss";

type Tab = {key: string; label: string};

type TabsProps = {
  tabs: readonly Tab[];
  index: number;
  onIndexChange: (index: number) => void;
  // "fill": tabs share the width. "inline": tabs sit left-aligned.
  layout?: "fill" | "inline";
  className?: string;
};

// Tab labels with an underline on the active one. Pair with <Pager> for
// swipeable content.
export const Tabs = ({
  tabs,
  index,
  onIndexChange,
  layout = "fill",
  className,
}: TabsProps) => (
  <div
    role="tablist"
    className={[styles.tabs, styles[layout], className]
      .filter(Boolean)
      .join(" ")}
  >
    {tabs.map((tab, i) => (
      <button
        key={tab.key}
        type="button"
        role="tab"
        aria-selected={i === index}
        className={styles.tab}
        onClick={() => onIndexChange(i)}
      >
        {tab.label}
      </button>
    ))}
  </div>
);
