import {useMemo, useState} from "react";
import {useNavigate} from "react-router";

import {
  type Scrapbook,
  useReorderScrapbookMutation,
  useScrapbookCoversQuery,
  useUserScrapbooksQuery,
} from "@/api/scrap";
import {IconProfileList} from "@/assets/icons";
import {CoverArt, Header, SortableList, Spinner, useDialog} from "@/components";
import {scrapbookOrder} from "@/utils";

import styles from "./index.module.scss";

export default function ScrapbookOrder() {
  const navigate = useNavigate();
  const dialog = useDialog();
  const {data: scrapbooks = [], isLoading} = useUserScrapbooksQuery();
  const reorderScrapbook = useReorderScrapbookMutation();

  const sortedScrapbooks = useMemo(
    () => scrapbookOrder.sort(scrapbooks),
    [scrapbooks],
  );
  const {coverMap} = useScrapbookCoversQuery(
    sortedScrapbooks.map((scrapbook) => scrapbook.id),
  );
  // null until the user drags; until then follow the saved order.
  const [reordered, setReordered] = useState<Scrapbook[] | null>(null);
  const items = reordered ?? sortedScrapbooks;

  const handleSave = async () => {
    const ids = items.map((item) => item.id);
    try {
      // The server places each scrapbook between its neighbours, one at a time.
      for (const [index, id] of ids.entries()) {
        await reorderScrapbook.mutateAsync({
          id,
          prevId: ids[index - 1] ?? null,
          nextId: ids[index + 1] ?? null,
        });
      }
      scrapbookOrder.setIds(ids);
      navigate(-1);
    } catch {
      await dialog.alert("스크랩북 순서 저장에 실패했어요.", "오류");
    }
  };

  return (
    <div className={styles.page}>
      <Header
        title="스크랩북 순서"
        right={
          <button
            type="button"
            className={styles.saveButton}
            disabled={reorderScrapbook.isPending}
            onClick={handleSave}
          >
            {reorderScrapbook.isPending ? "저장중" : "저장"}
          </button>
        }
      />

      {isLoading ? (
        <div className={styles.loading}>
          <Spinner size="sm" />
        </div>
      ) : (
        <div className={styles.list}>
          <SortableList
            items={items}
            getId={(item) => item.id}
            onReorder={setReordered}
            renderItem={(item) => (
              <div className={styles.row}>
                <CoverArt cover={coverMap[item.id]} className={styles.cover} />
                <span className={styles.name}>{item.name}</span>
                <span className={styles.count}>({item.textCount})</span>
                <IconProfileList className={styles.handle} aria-hidden />
              </div>
            )}
          />
        </div>
      )}
    </div>
  );
}
