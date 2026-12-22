import {useEffect, useRef} from "react";

// Calls `loadMore` when the returned ref's element scrolls into view (within
// `rootMargin`). Put the ref on a sentinel after the last item and render it
// only while there is more to load. `count` (items loaded so far) re-arms the
// observer, so a sentinel still in view after a page loads fetches the next.
export const useLoadMore = <T extends Element>(
  loadMore: () => void,
  {enabled = true, count = 0, rootMargin = "200px"} = {},
) => {
  const ref = useRef<T>(null);
  const latest = useRef(loadMore);
  useEffect(() => {
    latest.current = loadMore;
  });

  useEffect(() => {
    const target = ref.current;
    if (!target || !enabled) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current();
      },
      {rootMargin},
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [enabled, count, rootMargin]);

  return ref;
};
