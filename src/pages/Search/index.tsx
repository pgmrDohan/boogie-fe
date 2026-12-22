import {useEffect, useRef, useState} from "react";
import {useNavigate} from "react-router";

import {useSearchTextsInfiniteQuery} from "@/api/article";
import {useUserSearchQuery} from "@/api/user";
import {IconBack, IconClose, IconSearch} from "@/assets/icons";
import {AdSlot, Pager, Tabs} from "@/components";
import {
  useContentVisibility,
  useDebouncedValue,
  useLoadMore,
  useSession,
  useStorage,
} from "@/hooks";
import {Events, track} from "@/utils";

import {
  SearchEmpty,
  SearchStatus,
  TextResultGrid,
  UserResultList,
} from "./components/SearchResults";
import styles from "./index.module.scss";
import {
  clearRecentSearches,
  parseRecentSearches,
  RECENT_SEARCHES_KEY,
  removeRecentSearch,
  saveRecentSearch,
} from "./recentSearches";

const TABS = [
  {key: "text", label: "글"},
  {key: "follow", label: "글쓴이"},
] as const;

export default function Search() {
  const navigate = useNavigate();
  const {userId} = useSession();
  const isContentVisible = useContentVisibility();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const debouncedQuery = useDebouncedValue(query, 500);
  const recentSearches = parseRecentSearches(useStorage(RECENT_SEARCHES_KEY));

  const hasQuery = debouncedQuery.length > 0;
  const isTyping = query !== debouncedQuery;

  // A settled query counts as a search: log it and remember it.
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) return;
    track(Events.SEARCH_QUERY_ENTERED, {query: trimmed});
    saveRecentSearch(trimmed);
  }, [debouncedQuery]);

  const texts = useSearchTextsInfiniteQuery(
    {sortBy: "latest", limit: 20, q: debouncedQuery},
    {enabled: hasQuery},
  );
  const users = useUserSearchQuery(debouncedQuery);

  const allTexts = texts.data?.pages.flatMap((page) => page.data) ?? [];
  const loadMoreRef = useLoadMore<HTMLDivElement>(
    () => {
      if (texts.hasNextPage && !texts.isFetchingNextPage)
        void texts.fetchNextPage();
    },
    {enabled: !!texts.hasNextPage, count: allTexts.length},
  );
  const textItems = allTexts.filter((item) =>
    isContentVisible(item.id, item.owner?.id ?? item.owner?._id),
  );
  const userItems = (users.data ?? []).filter((user) =>
    isContentVisible(undefined, user.id),
  );

  const changeTab = (next: number) => {
    if (next === index) return;
    track(Events.SEARCH_TAB_SWITCHED, {
      from: TABS[index]?.key,
      to: TABS[next]?.key,
    });
    setIndex(next);
    window.scrollTo({top: 0});
  };

  const clearQuery = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  const removeRecent = (i: number) => {
    track(Events.SEARCH_RECENT_REMOVED, {query: recentSearches[i]});
    removeRecentSearch(i);
  };

  const clearAll = () => {
    track(Events.SEARCH_RECENT_CLEARED);
    clearRecentSearches();
  };

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <form
          role="search"
          className={styles.bar}
          onSubmit={(event) => {
            event.preventDefault();
            inputRef.current?.blur();
          }}
        >
          <button
            type="button"
            className={styles.iconButton}
            aria-label="뒤로 가기"
            onClick={() => navigate(-1)}
          >
            <IconBack className={styles.backIcon} />
          </button>
          <div className={styles.field}>
            <IconSearch className={styles.searchIcon} aria-hidden />
            <input
              ref={inputRef}
              type="search"
              className={styles.input}
              placeholder="검색어를 입력하세요"
              aria-label="검색어"
              enterKeyHint="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoFocus
            />
            {query.length > 0 && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label="검색어 지우기"
                onClick={clearQuery}
              >
                <IconClose className={styles.closeIcon} />
              </button>
            )}
          </div>
        </form>
        {hasQuery && (
          <Tabs
            tabs={TABS}
            index={index}
            onIndexChange={changeTab}
            layout="inline"
            className={styles.tabs}
          />
        )}
      </div>

      <AdSlot
        slot={import.meta.env.VITE_ADSENSE_SLOT_SEARCH}
        className={styles.ad}
      />

      {hasQuery ? (
        <Pager index={index} onIndexChange={changeTab} className={styles.pager}>
          {isTyping || texts.isLoading ? (
            <SearchStatus label={isTyping ? "검색 중..." : undefined} />
          ) : textItems.length > 0 ? (
            <>
              <TextResultGrid items={textItems} />
              {texts.hasNextPage && <div ref={loadMoreRef} aria-hidden />}
            </>
          ) : (
            <SearchEmpty />
          )}
          {isTyping || users.isLoading ? (
            <SearchStatus />
          ) : userItems.length > 0 ? (
            <UserResultList users={userItems} myId={userId} />
          ) : (
            <SearchEmpty />
          )}
        </Pager>
      ) : (
        <section
          className={styles.recent}
          aria-labelledby="recent-searches-title"
        >
          <div className={styles.recentHeader}>
            <h2 id="recent-searches-title" className={styles.recentTitle}>
              최근 검색어
            </h2>
            <button
              type="button"
              className={styles.clearAll}
              onClick={clearAll}
            >
              전체 지우기
            </button>
          </div>
          <ul className={styles.recentList}>
            {recentSearches.map((search, i) => (
              <li key={`${search}-${i}`} className={styles.recentItem}>
                <button
                  type="button"
                  className={styles.recentText}
                  onClick={() => setQuery(search)}
                >
                  {search}
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`${search} 삭제`}
                  onClick={() => removeRecent(i)}
                >
                  <IconClose className={styles.closeIcon} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
