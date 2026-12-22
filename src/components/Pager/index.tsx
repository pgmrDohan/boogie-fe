import {Children, type ReactNode, useEffect, useRef} from "react";

import styles from "./index.module.scss";

type PagerProps = {
  index: number;
  onIndexChange: (index: number) => void;
  children: ReactNode;
  // Disable swiping when pages should only change programmatically (e.g. a
  // step-by-step form).
  swipeable?: boolean;
  className?: string;
};

// Horizontally swipeable pages using CSS scroll-snap. The browser does the
// gesture, momentum and snapping; we only sync the visible page with `index`.
export const Pager = ({
  index,
  onIndexChange,
  children,
  swipeable = true,
  className,
}: PagerProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const current = useRef(index);

  // index -> scroll position
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const page = el.children[index] as HTMLElement | undefined;
    if (page && Math.round(el.scrollLeft / el.clientWidth) !== index) {
      current.current = index;
      el.scrollTo({left: page.offsetLeft, behavior: "smooth"});
    }
  }, [index]);

  // scroll position -> index, once scrolling settles
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScrollEnd = () => {
      const next = Math.round(el.scrollLeft / el.clientWidth);
      if (next !== current.current) {
        current.current = next;
        onIndexChange(next);
      }
    };
    el.addEventListener("scrollend", onScrollEnd);
    return () => el.removeEventListener("scrollend", onScrollEnd);
  }, [onIndexChange]);

  return (
    <div
      ref={ref}
      className={[styles.pager, !swipeable && styles.locked, className]
        .filter(Boolean)
        .join(" ")}
    >
      {Children.map(children, (child, i) => (
        <section
          className={styles.page}
          aria-hidden={i !== index}
          inert={i !== index}
        >
          {child}
        </section>
      ))}
    </div>
  );
};
