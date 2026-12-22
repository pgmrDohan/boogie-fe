import {useEffect, useMemo, useState} from "react";
import {useNavigate} from "react-router";

import {
  useCatalogCoversQuery,
  useCatalogsQuery,
  useReorderCatalogMutation,
} from "@/api/catalog";
import {IconProfileList} from "@/assets/icons";
import {CoverArt, Header, SortableList, Spinner} from "@/components";
import {collectionOrder} from "@/utils";

import styles from "./index.module.scss";

type CollectionItem = {id: string; title: string; textCount: number};

const isDefined = <T,>(value: T | undefined): value is T => value !== undefined;

export default function CollectionOrder() {
  const navigate = useNavigate();
  const {data: catalogs, isLoading} = useCatalogsQuery();
  const reorderCatalogMutation = useReorderCatalogMutation();
  const [orderIds, setOrderIds] = useState<string[]>();
  const [isSaving, setIsSaving] = useState(false);

  const collections = useMemo(
    () =>
      (catalogs ?? [])
        .map((catalog) => ({
          id: catalog._id || catalog.id || "",
          title: catalog.title || catalog.name || "제목 없는 카탈로그",
          textCount: catalog.relatedTexts?.length ?? catalog.textCount ?? 0,
        }))
        .filter((item) => !!item.id),
    [catalogs],
  );
  const {coverMap} = useCatalogCoversQuery(collections.map((item) => item.id));

  // Start from the order saved on this device (localStorage, so after mount).
  // Later refetches keep the order the user is editing.
  useEffect(() => {
    if (collections.length > 0) {
      setOrderIds(
        (ids) =>
          ids ?? collectionOrder.sort(collections).map((item) => item.id),
      );
    }
  }, [collections]);

  const ordered = useMemo(() => {
    const byId = new Map(collections.map((item) => [item.id, item]));
    return (orderIds ?? []).map((id) => byId.get(id)).filter(isDefined);
  }, [collections, orderIds]);

  const save = async () => {
    const ids = ordered.map((item) => item.id);
    setIsSaving(true);
    try {
      for (const [index, id] of ids.entries()) {
        await reorderCatalogMutation.mutateAsync({
          id,
          prevId: ids[index - 1] ?? null,
          nextId: ids[index + 1] ?? null,
        });
      }
      collectionOrder.setIds(ids);
      navigate(-1);
    } catch {
      setIsSaving(false);
    }
  };

  return (
    <main className={styles.page}>
      <Header
        title="목록 순서"
        right={
          <button
            type="button"
            className={styles.save}
            onClick={save}
            disabled={isSaving}
          >
            {isSaving ? "저장중" : "저장"}
          </button>
        }
      />
      {isLoading ? (
        <div className={styles.loading}>
          <Spinner />
        </div>
      ) : (
        <div className={styles.list}>
          <SortableList<CollectionItem>
            items={ordered}
            getId={(item) => item.id}
            onReorder={(items) => setOrderIds(items.map((item) => item.id))}
            renderItem={(item) => (
              <div className={styles.row}>
                <CoverArt cover={coverMap[item.id]} className={styles.cover} />
                <p className={styles.name}>
                  <span className={styles.title}>{item.title}</span>
                  <span className={styles.count}>({item.textCount})</span>
                </p>
                <IconProfileList className={styles.handle} aria-hidden />
              </div>
            )}
          />
        </div>
      )}
    </main>
  );
}
