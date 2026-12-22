import {useQuery} from "@tanstack/react-query";
import {useState} from "react";
import {useLocation, useNavigate} from "react-router";

import {IconSearch, IconX} from "@/assets/icons";
import {Header, Spinner, TextCover} from "@/components";
import {useDebouncedValue, useWriteDraft} from "@/hooks";
import {backToWrite, type DraftContent} from "@/utils";

import styles from "./index.module.scss";
import {searchContent} from "./search";

const CONTENT_TYPES: DraftContent["type"][] = ["도서", "영화"];

// /write/content
export default function AddContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [, update] = useWriteDraft();
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<DraftContent["type"] | null>(
    null,
  );

  const searchTerm = useDebouncedValue(query.trim(), 200);
  const search = useQuery({
    queryKey: ["content-search", searchTerm],
    queryFn: () => searchContent(searchTerm),
    enabled: !!searchTerm,
  });

  const results = searchTerm ? (search.data ?? []) : [];
  const filteredResults = activeFilter
    ? results.filter((item) => item.type === activeFilter)
    : results;

  const select = (item: DraftContent) => {
    update({content: item});
    backToWrite(navigate, location);
  };

  return (
    <>
      <Header title="글감" />
      <main className={styles.content}>
        <div className={styles.searchSection}>
          <form
            role="search"
            className={styles.searchBar}
            onSubmit={(event) => {
              event.preventDefault();
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <IconSearch className={styles.searchIcon} />
            <input
              className={styles.searchInput}
              type="search"
              enterKeyHint="search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="검색어 입력"
              aria-label="글감 검색"
            />
            {query.length > 0 && (
              <button
                type="button"
                className={styles.clear}
                aria-label="검색어 지우기"
                onClick={() => setQuery("")}
              >
                <IconX />
              </button>
            )}
          </form>
          <div className={styles.filters}>
            {CONTENT_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                className={styles.filter}
                aria-pressed={activeFilter === type}
                onClick={() =>
                  setActiveFilter((previous) =>
                    previous === type ? null : type,
                  )
                }
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {search.isFetching ? (
          <div className={styles.loading}>
            <Spinner size="sm" tone="brand" />
          </div>
        ) : (
          <>
            <ul className={styles.results}>
              {filteredResults.map((item, index) => (
                <li key={`${item.type}-${item.title}-${index}`}>
                  <button
                    type="button"
                    className={styles.card}
                    onClick={() => select(item)}
                  >
                    <TextCover
                      image={item.image}
                      className={styles.thumbnail}
                    />
                    <span className={styles.cardContent}>
                      <span className={styles.cardTitle}>{item.title}</span>
                      <span className={styles.meta}>
                        <span>{item.type}</span>
                        {!!item.author && <span>{item.author}</span>}
                        {!!item.year && <span>{item.year}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {!!searchTerm &&
              search.isFetched &&
              filteredResults.length === 0 && (
                <p className={styles.empty}>검색 결과가 없습니다.</p>
              )}
          </>
        )}
      </main>
    </>
  );
}
