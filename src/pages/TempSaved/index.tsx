import dayjs from "dayjs";
import {useLocation, useNavigate} from "react-router";

import {Header} from "@/components";
import {useStorage} from "@/hooks";
import {
  parseTempSavedArticles,
  TEMP_SAVED_ARTICLE_STORAGE_KEY,
  type TempSavedArticle,
  tempSavedToDraft,
  updateDraft,
} from "@/utils";

import styles from "./index.module.scss";

const formatSavedAt = (savedAt: string) => {
  const date = dayjs(savedAt);
  return date.isValid() ? date.format("YYYY.MM.DD HH:mm") : "";
};

// /write/drafts
export default function TempSaved() {
  const navigate = useNavigate();
  const location = useLocation();
  // Reactive read of the saved list (replaces RN's useFocusEffect reload).
  const drafts = parseTempSavedArticles(
    useStorage(TEMP_SAVED_ARTICLE_STORAGE_KEY),
  );

  const restore = (draft: TempSavedArticle) => {
    if (location.key !== "default") {
      // Opened from /write: restore into the current draft and go back to it.
      updateDraft(tempSavedToDraft(draft));
      navigate(-1);
    } else {
      navigate(`/write?draft=${encodeURIComponent(draft.id)}`, {replace: true});
    }
  };

  return (
    <>
      <Header title="임시저장글" />
      <main className={styles.content}>
        <div className={styles.guide}>
          <p>글은 100일까지 보관되어요.</p>
          <p>100일이 지나면 자동으로 글이 삭제되어요.</p>
        </div>
        {drafts.length > 0 ? (
          <ul className={styles.list}>
            {drafts.map((draft) => (
              <li key={draft.id}>
                <button
                  type="button"
                  className={styles.item}
                  onClick={() => restore(draft)}
                >
                  <span className={styles.itemTitle}>{draft.title}</span>
                  <time className={styles.itemDate} dateTime={draft.savedAt}>
                    {formatSavedAt(draft.savedAt)}
                  </time>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>아직 임시저장된 글이 없어요.</p>
        )}
      </main>
    </>
  );
}
