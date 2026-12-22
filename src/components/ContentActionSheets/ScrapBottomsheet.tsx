import {useNavigate} from "react-router";

import {
  useAddTextToScrapbookMutation,
  useUserScrapbooksQuery,
} from "@/api/scrap";
import {IconPlus} from "@/assets/icons";
import {BottomSheet} from "@/components/BottomSheet";
import {TextCover} from "@/components/TextCover";

import {SheetHeader} from "./SheetHeader";
import type {ContentSheetProps} from "./types";

import styles from "./ScrapBottomsheet.module.scss";

type ScrapBottomsheetProps = ContentSheetProps & {
  // The text to save. Without it the scrapbooks are listed but not selectable.
  textId?: string;
  // Called after the text was added (the sheet has already been closed).
  onScrapped?: () => void;
};

// Picks a scrapbook to save a text into, or goes to /scraps to create one.
export const ScrapBottomsheet = ({
  open,
  onClose,
  textId,
  onScrapped,
}: ScrapBottomsheetProps) => {
  const navigate = useNavigate();
  const {data: scrapbooks = []} = useUserScrapbooksQuery({enabled: open});
  const addText = useAddTextToScrapbookMutation();

  const handleSelect = (scrapbookId: string) => {
    if (!textId || addText.isPending) return;
    addText.mutate(
      {scrapbookId, textId},
      {
        onSuccess: () => {
          onClose();
          onScrapped?.();
        },
      },
    );
  };

  const handleAddList = () => {
    onClose();
    navigate("/scraps");
  };

  return (
    <BottomSheet open={open} onClose={onClose} aria-label="저장할 스크랩북">
      <SheetHeader title="저장할 스크랩북" onClose={onClose} />
      <div className={styles.body}>
        <button
          type="button"
          className={styles.addButton}
          onClick={handleAddList}
        >
          <IconPlus className={styles.addIcon} aria-hidden />
          목록 추가하기
        </button>
        <ul className={styles.list}>
          {scrapbooks.map((scrapbook) => (
            <li key={scrapbook.id}>
              <button
                type="button"
                className={styles.item}
                disabled={!textId || addText.isPending}
                onClick={() => handleSelect(scrapbook.id)}
              >
                <TextCover
                  image={scrapbook.coverImage}
                  className={styles.cover}
                />
                <span className={styles.info}>
                  <span className={styles.name}>{scrapbook.name}</span>
                  <span className={styles.count}>{scrapbook.textCount}글</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </BottomSheet>
  );
};
