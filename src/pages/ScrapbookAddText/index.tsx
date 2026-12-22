import {useQueryClient} from "@tanstack/react-query";
import {useState} from "react";
import {useNavigate, useParams} from "react-router";

import {useTextFeedQuery} from "@/api/article";
import {scrapKeys, useAddTextToScrapbookMutation} from "@/api/scrap";
import {Header, Spinner, TextPickCard} from "@/components";
import {normalizeImageUrl} from "@/utils";

import styles from "./index.module.scss";

export default function ScrapbookAddText() {
  const {scrapbookId = ""} = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {data: feed = [], isLoading} = useTextFeedQuery();
  const addTextMutation = useAddTextToScrapbookMutation();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  const toggle = (textId: string) =>
    setSelectedIds((ids) =>
      ids.includes(textId)
        ? ids.filter((id) => id !== textId)
        : [...ids, textId],
    );

  const complete = async () => {
    if (selectedIds.length === 0) return;
    setIsAdding(true);
    try {
      for (const textId of selectedIds) {
        await addTextMutation.mutateAsync({scrapbookId, textId});
      }
      await queryClient.invalidateQueries({
        queryKey: scrapKeys.cover(scrapbookId),
      });
      navigate(-1);
    } catch {
      // Failures are ignored, as in the app; the user can try again.
      setIsAdding(false);
    }
  };

  return (
    <main className={styles.page}>
      <Header
        title="스크랩 추가"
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
      {isLoading ? (
        <div className={styles.loading}>
          <Spinner />
        </div>
      ) : (
        <ul className={styles.grid}>
          {feed.map((item) => (
            <li key={item.id}>
              <TextPickCard
                title={item.title}
                image={normalizeImageUrl(item.image)}
                generatedDate={item.generatedDate}
                exposure={item.exposure}
                selected={selectedIds.includes(item.id)}
                onToggle={() => toggle(item.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
