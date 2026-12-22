import {useState} from "react";
import {useLocation, useNavigate} from "react-router";

import {useCatalogsQuery, useCreateCatalogMutation} from "@/api/catalog";
import {IconPlus, IconProfileClose} from "@/assets/icons";
import {BottomSheet, Header} from "@/components";
import {useWriteDraft} from "@/hooks";
import {backToWrite} from "@/utils";

import styles from "./index.module.scss";

const NAME_MAX_LENGTH = 8;

// /write/catalog
export default function SelectCatalog() {
  const navigate = useNavigate();
  const location = useLocation();
  const [draft, update] = useWriteDraft();
  const {data: catalogs} = useCatalogsQuery();
  const createCatalog = useCreateCatalogMutation();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newCatalogName, setNewCatalogName] = useState("");

  const handleSelect = (catalogId: string) => {
    update({catalogId});
    backToWrite(navigate, location);
  };

  const handleCreate = () => {
    const name = newCatalogName.trim();
    if (createCatalog.isPending || !name) return;
    createCatalog.mutate(
      {
        name,
        description: "일상에서 발견한 영감을 모아두는 공간",
        coverType: 1,
        isPublic: false,
      },
      {
        onSuccess: () => {
          setNewCatalogName("");
          setSheetOpen(false);
        },
      },
    );
  };

  return (
    <>
      <Header title="목록" />
      <main className={styles.content}>
        <button
          type="button"
          className={styles.create}
          onClick={() => setSheetOpen(true)}
        >
          <IconPlus className={styles.plusIcon} />
          목록 추가하기
        </button>
        <ul>
          {(catalogs ?? []).map((catalog) => {
            const catalogId = catalog._id || catalog.id || "";
            return (
              <li key={catalogId}>
                <button
                  type="button"
                  className={styles.catalog}
                  disabled={!catalogId}
                  aria-current={catalogId === draft.catalogId || undefined}
                  onClick={() => handleSelect(catalogId)}
                >
                  <span className={styles.catalogTitle}>
                    {catalog.title || catalog.name || "제목 없는 카탈로그"}
                  </span>
                  <span className={styles.catalogCount}>
                    ({catalog.relatedTexts?.length ?? catalog.textCount ?? 0})
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </main>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)}>
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            handleCreate();
          }}
        >
          <div className={styles.inputCard}>
            <input
              className={styles.input}
              autoFocus
              maxLength={NAME_MAX_LENGTH}
              enterKeyHint="done"
              value={newCatalogName}
              onChange={(event) => setNewCatalogName(event.target.value)}
              placeholder="목록 이름을 입력하세요"
              aria-label="목록 이름"
            />
            {newCatalogName.length > 0 && (
              <button
                type="button"
                className={styles.clear}
                aria-label="지우기"
                onClick={() => setNewCatalogName("")}
              >
                <IconProfileClose />
              </button>
            )}
          </div>
          <p className={styles.count}>
            {newCatalogName.length}/{NAME_MAX_LENGTH}
          </p>
        </form>
      </BottomSheet>
    </>
  );
}
