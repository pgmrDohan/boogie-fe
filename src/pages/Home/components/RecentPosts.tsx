import {useEffect, useRef} from "react";

import {PostCard} from "@/components";

import type {HomeCard} from "@/pages/Home/cards";
import {Section} from "./Section";
import styles from "./RecentPosts.module.scss";

type RecentPostsProps = {
  title: string;
  cards: HomeCard[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
};

// Horizontal strip of recently scrapped / read posts that loads more as the
// end scrolls into view.
export const RecentPosts = ({
  title,
  cards,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: RecentPostsProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  const sentinelRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const sentinel = sentinelRef.current;
    if (!list || !sentinel || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchNextPage();
      },
      {root: list, rootMargin: "0% 40% 0% 0%"},
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [cards.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (cards.length === 0) return null;

  return (
    <Section title={title}>
      <ul ref={listRef} className={styles.list}>
        {cards.map((card, index) => (
          <li key={`${card.id}-${index}`} className={styles.item}>
            <PostCard
              postId={card.id}
              image={card.imageUrl}
              color={card.coverColor}
              author={card.authorName}
              authorImage={card.authorProfileImageUrl}
              count={card.shine}
              className={styles.card}
            />
          </li>
        ))}
        {hasNextPage && (
          <li ref={sentinelRef} className={styles.sentinel} aria-hidden />
        )}
      </ul>
    </Section>
  );
};
