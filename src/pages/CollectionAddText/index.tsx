import {useState} from "react";
import {useNavigate, useParams} from "react-router";

import {useSearchTextsInfiniteQuery} from "@/api/article";
import {
  useAddTextToCatalogMutation,
  useCatalogsContainingTextsQuery,
} from "@/api/catalog";
import {isHttpError} from "@/api/client";
import {useUserInfoQuery} from "@/api/user";
import {ImageSearchEmpty} from "@/assets/images";
import {Header, Spinner, TextPickCard, useDialog} from "@/components";
import {useLoadMore} from "@/hooks";
import {normalizeImageUrl} from "@/utils";

import styles from "./index.module.scss";

export default function CollectionAddText() {
  const {catalogId = ""} = useParams();
  const navigate = useNavigate();
  const dialog = useDialog();
  const {data: userInfo} = useUserInfoQuery();
  const {
    data: textsData,
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useSearchTextsInfiniteQuery(
    {authorId: userInfo?.id, sortBy: "latest", limit: 50},
    {enabled: !!userInfo?.id},
  );
  const texts = textsData?.pages.flatMap((page) => page.data) ?? [];
  const loadMoreRef = useLoadMore<HTMLDivElement>(
    () => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
    },
    {enabled: !!hasNextPage, count: texts.length},
  );
  const {containingMap, isLoading: isContainingLoading} =
    useCatalogsContainingTextsQuery(texts.map((text) => text.id));
  const addTextMutation = useAddTextToCatalogMutation();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  const isAlreadyAdded = (textId: string) =>
    (containingMap[textId] ?? []).some(
      (catalog) => (catalog._id || catalog.id) === catalogId,
    );

  const toggle = (textId: string) =>
    setSelectedIds((ids) =>
      ids.includes(textId)
        ? ids.filter((id) => id !== textId)
        : [...ids, textId],
    );

  const complete = async () => {
    if (selectedIds.length === 0) return;
    setIsAdding(true);

    let duplicateCount = 0;
    let successCount = 0;
    for (const textId of selectedIds) {
      try {
        await addTextMutation.mutateAsync({catalogId, textId});
        successCount += 1;
      } catch (error) {
        if (isHttpError(error, 409)) {
          duplicateCount += 1;
          continue;
        }
        setIsAdding(false);
        await dialog.alert("목록에 글을 추가하지 못했습니다.", "오류");
        return;
      }
    }

    if (successCount > 0) {
      navigate(-1);
      return;
    }
    setIsAdding(false);
    if (duplicateCount > 0)
      await dialog.alert("이미 목록에 추가된 글입니다.", "안내");
  };

  return (
    <main className={styles.page}>
      <Header
        title="글 추가"
        right={
          <button
            type="button"
            className={
              selectedIds.length > 0
                ? `${styles.complete} ${styles.completeActive}`
                : styles.complete
            }
            onClick={complete}
            disabled={selectedIds.length === 0 || isAdding}
          >
            {isAdding ? "추가 중..." : "완료"}
          </button>
        }
      />
      {/* Later pages keep the grid; only the first load waits for the
          "already added" flags. */}
      {isLoading ||
      ((textsData?.pages.length ?? 0) <= 1 && isContainingLoading) ? (
        <div className={styles.loading}>
          <Spinner />
        </div>
      ) : (
        <ul className={styles.grid}>
          {texts.map((text) => (
            <li key={text.id}>
              <TextPickCard
                title={text.title}
                image={normalizeImageUrl(
                  text.image || text.owner?.profileImage,
                )}
                emptyImage={ImageSearchEmpty}
                generatedDate={text.generatedDate}
                exposure={text.exposure}
                selected={selectedIds.includes(text.id)}
                added={isAlreadyAdded(text.id)}
                onToggle={() => toggle(text.id)}
              />
            </li>
          ))}
        </ul>
      )}
      {hasNextPage && <div ref={loadMoreRef} aria-hidden />}
    </main>
  );
}
