import {useState} from "react";
import {Link} from "react-router";

import {
  type TextSearchParams,
  useSearchTextsInfiniteQuery,
} from "@/api/article";
import {
  IconCheckLine,
  IconCommentSmall,
  IconDown,
  IconGrid,
  IconLike,
  IconList,
} from "@/assets/icons";
import {BottomSheet, ShineCount, TextCover} from "@/components";
import {useLoadMore} from "@/hooks";
import {
  daysAgo,
  Events,
  formatCount,
  formatDate,
  normalizeImageUrl,
  track,
} from "@/utils";

import styles from "./PostsTab.module.scss";

const SORT_OPTIONS: {
  label: string;
  value: NonNullable<TextSearchParams["sortBy"]>;
}[] = [
  {label: "인기순", value: "popularity"},
  {label: "최신순", value: "latest"},
  {label: "오래된 순", value: "oldest"},
];

type PostsTabProps = {authorId?: string};

export const PostsTab = ({authorId}: PostsTabProps) => {
  const [sort, setSort] = useState(SORT_OPTIONS[1]);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isGridView, setIsGridView] = useState(true);

  const {data, hasNextPage, isFetchingNextPage, fetchNextPage} =
    useSearchTextsInfiniteQuery(
      {authorId, sortBy: sort.value, limit: 20},
      {enabled: !!authorId},
    );
  const items = data?.pages.flatMap((page) => page.data) ?? [];
  const loadMoreRef = useLoadMore<HTMLDivElement>(
    () => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
    },
    {enabled: !!hasNextPage, count: items.length},
  );
  const posts = items.map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.text,
    age: daysAgo(item.generatedDate),
    date: formatDate(item.generatedDate),
    stars: item.shine ?? 0,
    comments: item.commentCount,
    image: normalizeImageUrl(item.image || item.owner?.profileImage),
  }));

  const selectSort = (option: (typeof SORT_OPTIONS)[number]) => {
    track(Events.PROFILE_SORT_SELECTED, {sort_by: option.label});
    setSort(option);
    setIsSortOpen(false);
  };

  const selectView = (grid: boolean) => {
    track(Events.PROFILE_VIEW_MODE_TOGGLED, {
      view_mode: grid ? "grid" : "list",
    });
    setIsGridView(grid);
  };

  return (
    <div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.sortButton}
          aria-haspopup="dialog"
          onClick={() => setIsSortOpen(true)}
        >
          {sort.label}
          <IconDown className={styles.chevron} aria-hidden />
        </button>
        <div className={styles.viewToggle}>
          <button
            type="button"
            className={styles.viewButton}
            aria-label="그리드로 보기"
            aria-pressed={isGridView}
            onClick={() => selectView(true)}
          >
            <IconGrid aria-hidden />
          </button>
          <button
            type="button"
            className={styles.viewButton}
            aria-label="리스트로 보기"
            aria-pressed={!isGridView}
            onClick={() => selectView(false)}
          >
            <IconList aria-hidden />
          </button>
        </div>
      </div>

      {isGridView ? (
        <ul className={styles.grid}>
          {posts.map((post) => (
            <li key={post.id}>
              <Link to={`/viewer/${post.id}`} className={styles.gridItem}>
                <TextCover image={post.image} className={styles.gridCard} />
                <span className={styles.gridFooter}>
                  <span>{post.date}</span>
                  <ShineCount count={post.stars} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul>
          {posts.map((post) => (
            <li key={post.id} className={styles.listItem}>
              <Link to={`/viewer/${post.id}`} className={styles.listLink}>
                <span className={styles.listText}>
                  <span className={styles.listTitle}>{post.title}</span>
                  <span className={styles.listSubtitle}>{post.subtitle}</span>
                  <span className={styles.listMeta}>
                    <span>{post.age}</span>
                    <span className={styles.listMetaItem}>
                      <IconLike className={styles.metaIcon} aria-hidden />
                      {formatCount(post.stars)}
                    </span>
                    <span className={styles.listMetaItem}>
                      <IconCommentSmall
                        className={styles.metaIcon}
                        aria-hidden
                      />
                      {formatCount(post.comments)}
                    </span>
                  </span>
                </span>
                {post.image && (
                  <TextCover
                    image={post.image}
                    className={styles.listThumbnail}
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {hasNextPage && <div ref={loadMoreRef} aria-hidden />}

      <BottomSheet open={isSortOpen} onClose={() => setIsSortOpen(false)}>
        <ul className={styles.sortOptions}>
          {SORT_OPTIONS.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                className={styles.sortOption}
                aria-pressed={option.value === sort.value}
                onClick={() => selectSort(option)}
              >
                {option.label}
                {option.value === sort.value && (
                  <IconCheckLine className={styles.check} aria-hidden />
                )}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </div>
  );
};
