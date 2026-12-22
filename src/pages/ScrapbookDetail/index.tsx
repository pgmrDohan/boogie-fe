import {useMemo, useState} from "react";
import {Link, useNavigate, useParams, useSearchParams} from "react-router";

import {
  type TextSearchItem,
  type TextSearchParams,
  useSearchTextsInfiniteQuery,
} from "@/api/article";
import {
  useCatalogByIdQuery,
  useCatalogCoverQuery,
  useDeleteCatalogMutation,
  useRemoveTextFromCatalogMutation,
} from "@/api/catalog";
import {
  useDeleteScrapbookMutation,
  useRemoveTextFromScrapbookMutation,
  useScrapbookByIdQuery,
  useScrapbookCoverQuery,
} from "@/api/scrap";
import {
  IconCheckLine,
  IconDown,
  IconGrid,
  IconList,
  IconProfileDots,
  IconProfileEdit,
  IconProfileTrash,
} from "@/assets/icons";
import {ImageSearchEmpty} from "@/assets/images";
import {
  BottomSheet,
  CoverGrid,
  Header,
  headerStyles,
  TextCover,
  useDialog,
} from "@/components";
import {useLoadMore} from "@/hooks";
import {formatDate, normalizeImageUrl} from "@/utils";

import {PostItem} from "./components/PostItem";
import styles from "./index.module.scss";

const SORT_OPTIONS = ["인기순", "최신순", "오래된 순"] as const;
type SortOption = (typeof SORT_OPTIONS)[number];

const SERVER_SORT: Record<SortOption, TextSearchParams["sortBy"]> = {
  "인기순": "popularity",
  "최신순": "latest",
  "오래된 순": "oldest",
};
const PAGE_SIZE = 20;

const time = (date: string) => new Date(date).getTime();

// Scrapbook texts are sorted by the search API. A catalog returns all its
// texts at once, so those are sorted here (popularity = 빛내기).
const sortPosts = (posts: TextSearchItem[], sortBy: SortOption) =>
  [...posts].sort((a, b) => {
    if (sortBy === "인기순") return (b.shine ?? 0) - (a.shine ?? 0);
    if (sortBy === "오래된 순")
      return time(a.generatedDate) - time(b.generatedDate);
    return time(b.generatedDate) - time(a.generatedDate);
  });

const toUrls = (urls: (string | null | undefined)[]) =>
  urls
    .map((url) => normalizeImageUrl(url))
    .filter((url): url is string => !!url);

// Detail of a scrapbook, or of a catalog (목록) with ?type=catalog.
// ?readOnly=1 hides editing (someone else's catalog).
export default function ScrapbookDetail() {
  const navigate = useNavigate();
  const dialog = useDialog();
  const {scrapbookId = ""} = useParams();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get("readOnly") === "1";
  const isCatalog = searchParams.get("type") === "catalog";

  const [isGridView, setIsGridView] = useState(true);
  const [sortBy, setSortBy] = useState<SortOption>("인기순");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [brokenCovers, setBrokenCovers] = useState<string[]>([]);

  const {data: scrapbook} = useScrapbookByIdQuery({
    id: scrapbookId,
    enabled: !isCatalog,
  });
  const {data: scrapbookCover} = useScrapbookCoverQuery({
    id: scrapbookId,
    enabled: !isCatalog,
  });
  const {data: catalog} = useCatalogByIdQuery({
    id: scrapbookId,
    enabled: isCatalog,
  });
  const {data: catalogCover} = useCatalogCoverQuery({
    id: scrapbookId,
    enabled: isCatalog,
  });
  const texts = useSearchTextsInfiniteQuery(
    {scrapbookId, sortBy: SERVER_SORT[sortBy], limit: PAGE_SIZE},
    {enabled: !isCatalog && !!scrapbookId},
  );
  const scrapbookTexts = useMemo(
    () => texts.data?.pages.flatMap((page) => page.data) ?? [],
    [texts.data],
  );
  const loadMoreRef = useLoadMore<HTMLDivElement>(
    () => {
      if (texts.hasNextPage && !texts.isFetchingNextPage)
        void texts.fetchNextPage();
    },
    {enabled: !isCatalog && !!texts.hasNextPage, count: scrapbookTexts.length},
  );

  const deleteScrapbook = useDeleteScrapbookMutation();
  const deleteCatalog = useDeleteCatalogMutation();
  const removeTextFromCatalog = useRemoveTextFromCatalogMutation();
  const removeTextFromScrapbook = useRemoveTextFromScrapbookMutation();

  const posts = useMemo(() => {
    if (!isCatalog) return scrapbookTexts;
    const catalogTexts = (catalog?.texts ?? []).map((text) => ({
      ...text,
      exposure: text.exposure ?? 0,
      star: text.star ?? false,
      commentCount: text.commentCount ?? 0,
      shine: text.shine ?? 0,
    }));
    return sortPosts(catalogTexts, sortBy);
  }, [catalog?.texts, isCatalog, sortBy, scrapbookTexts]);

  const cover = isCatalog ? catalogCover : scrapbookCover;
  const isGridCover = cover?.coverType === 2;
  const gridCoverImages = toUrls(cover?.topTextCovers ?? []).slice(0, 4);
  // Uploaded cover first, then the top article covers, then the first post.
  const coverCandidates = toUrls([
    isCatalog
      ? (catalogCover?.coverImage ?? catalog?.coverImage)
      : scrapbookCover?.coverImage,
    ...(cover?.topTextCovers ?? []),
    posts[0]?.image,
  ]);
  const coverImage = coverCandidates.find((url) => !brokenCovers.includes(url));

  const title =
    (isCatalog ? catalog?.name || catalog?.title : scrapbook?.name) ?? "";
  const createdAt = isCatalog
    ? catalog?.createdAt || catalog?.updatedAt
    : scrapbook?.createdAt;
  const textCount = isCatalog
    ? (catalog?.textCount ??
      catalog?.texts?.length ??
      catalog?.relatedTexts?.length ??
      0)
    : scrapbook?.textCount || 0;
  const description = isCatalog ? catalog?.description : scrapbook?.description;

  const editPath = isCatalog
    ? `/collections/${scrapbookId}/edit`
    : `/scrapbooks/${scrapbookId}/edit`;
  const addPath = isCatalog
    ? `/collections/${scrapbookId}/add`
    : `/scrapbooks/${scrapbookId}/add`;

  const handleDelete = async () => {
    setIsMenuOpen(false);
    const confirmed = await dialog.confirm({
      title: isCatalog
        ? "목록을 삭제하시겠습니까?"
        : "스크랩북을 삭제하시겠습니까?",
      message: isCatalog
        ? "관련 목록에 대한 모든 정보 및 글이 삭제됩니다"
        : "관련 스크랩북에 대한 모든 정보 및 글이 삭제됩니다",
      cancelText: "취소",
      confirmText: "삭제",
      destructive: true,
    });
    if (!confirmed) return;
    const goBack = {onSuccess: () => navigate(-1)};
    if (isCatalog) deleteCatalog.mutate(scrapbookId, goBack);
    else deleteScrapbook.mutate(scrapbookId, goBack);
  };

  const handleRemoveText = async (post: TextSearchItem) => {
    const confirmed = await dialog.confirm({
      title: "글 제거",
      message: isCatalog
        ? "이 목록에서 글을 제거하시겠습니까?"
        : "이 스크랩북에서 글을 제거하시겠습니까?",
      cancelText: "취소",
      confirmText: "제거",
      destructive: true,
    });
    if (!confirmed) return;
    if (isCatalog)
      removeTextFromCatalog.mutate({catalogId: scrapbookId, textId: post.id});
    else removeTextFromScrapbook.mutate({scrapbookId, textId: post.id});
  };

  const handleSelectSort = (option: SortOption) => {
    setSortBy(option);
    setIsSortOpen(false);
  };

  return (
    <div className={styles.page}>
      <Header
        right={
          !readOnly && (
            <button
              type="button"
              className={headerStyles.iconButton}
              aria-label="더보기"
              onClick={() => setIsMenuOpen(true)}
            >
              <IconProfileDots />
            </button>
          )
        }
      />

      <section className={styles.info}>
        {isGridCover ? (
          <div className={styles.cover}>
            <CoverGrid images={gridCoverImages} />
          </div>
        ) : (
          <TextCover
            image={coverImage}
            className={styles.cover}
            loading="eager"
            onError={() =>
              coverImage && setBrokenCovers((prev) => [...prev, coverImage])
            }
          />
        )}
        <div className={styles.details}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{title}</h1>
            {!isGridCover && coverCandidates.length === 0 && (
              <span className={styles.tempBadge}>임시</span>
            )}
          </div>
          <p className={styles.meta}>
            <span className={styles.date}>
              {createdAt ? formatDate(createdAt) : ""}
            </span>
            <span className={styles.metaDivider} aria-hidden />
            <span className={styles.count}>{textCount}글</span>
          </p>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </section>

      <hr className={styles.sectionDivider} />

      {posts.length === 0 ? (
        <div className={styles.empty}>
          <img className={styles.emptyImage} src={ImageSearchEmpty} alt="" />
          <p className={styles.emptyTitle}>
            {isCatalog ? "목록이 없습니다" : "스크랩 글이 없습니다"}
          </p>
          {!readOnly && (
            <Link to={addPath} className={styles.emptyButton}>
              {isCatalog ? "+ 글 추가하기" : "+ 추가하기"}
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className={styles.controls}>
            <button
              type="button"
              className={styles.sortButton}
              onClick={() => setIsSortOpen(true)}
            >
              {sortBy}
              <IconDown className={styles.chevron} aria-hidden />
            </button>
            <div
              className={styles.viewToggle}
              role="group"
              aria-label="보기 방식"
            >
              <button
                type="button"
                className={styles.viewButton}
                aria-label="격자로 보기"
                aria-pressed={isGridView}
                onClick={() => setIsGridView(true)}
              >
                <IconGrid aria-hidden />
              </button>
              <button
                type="button"
                className={styles.viewButton}
                aria-label="목록으로 보기"
                aria-pressed={!isGridView}
                onClick={() => setIsGridView(false)}
              >
                <IconList aria-hidden />
              </button>
            </div>
          </div>

          <ul className={isGridView ? styles.grid : styles.list}>
            {posts.map((post, index) => (
              <li key={`${post.id}-${index}`}>
                <PostItem
                  post={post}
                  isGridView={isGridView}
                  onLongPress={readOnly ? undefined : handleRemoveText}
                />
              </li>
            ))}
          </ul>
          {texts.hasNextPage && !isCatalog && (
            <div ref={loadMoreRef} aria-hidden />
          )}
        </>
      )}

      <BottomSheet open={isSortOpen} onClose={() => setIsSortOpen(false)}>
        <ul className={styles.sheetList}>
          {SORT_OPTIONS.map((option) => (
            <li key={option}>
              <button
                type="button"
                className={styles.sortOption}
                aria-pressed={sortBy === option}
                onClick={() => handleSelectSort(option)}
              >
                {option}
                {sortBy === option && (
                  <IconCheckLine className={styles.checkIcon} aria-hidden />
                )}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>

      {!readOnly && (
        <BottomSheet open={isMenuOpen} onClose={() => setIsMenuOpen(false)}>
          <ul className={styles.sheetList}>
            <li>
              <button
                type="button"
                className={styles.menuOption}
                onClick={() => navigate(editPath)}
              >
                <IconProfileEdit />
                편집
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`${styles.menuOption} ${styles.danger}`}
                onClick={handleDelete}
              >
                <IconProfileTrash />
                삭제
              </button>
            </li>
          </ul>
        </BottomSheet>
      )}
    </div>
  );
}
