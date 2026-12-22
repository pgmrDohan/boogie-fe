import {type FormEvent, useState} from "react";

import {useCreateCatalogMutation} from "@/api/catalog";
import {IconProfileClose} from "@/assets/icons";
import {BottomSheet} from "@/components";
import {Events, track} from "@/utils";

import styles from "./AddCollectionSheet.module.scss";

const MAX_LENGTH = 8;

type AddCollectionSheetProps = {open: boolean; onClose: () => void};

// Name a new collection and press Enter / "done" to create it.
export const AddCollectionSheet = ({
  open,
  onClose,
}: AddCollectionSheetProps) => {
  const [name, setName] = useState("");
  const createCatalog = useCreateCatalogMutation();

  const close = () => {
    setName("");
    onClose();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length === 0 || createCatalog.isPending) return;
    track(Events.PROFILE_COLLECTION_CREATED, {collection_name: trimmed});
    createCatalog.mutate(
      {
        name: trimmed,
        description: "일상에서 발견한 영감을 모아두는 공간",
        coverType: 1,
        isPublic: false,
      },
      {onSuccess: close},
    );
  };

  return (
    <BottomSheet open={open} onClose={close}>
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.inputRow}>
          <input
            className={styles.input}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={MAX_LENGTH}
            placeholder="목록 이름을 입력하세요"
            aria-label="목록 이름"
            enterKeyHint="done"
            autoFocus
          />
          {name.length > 0 && (
            <button
              type="button"
              className={styles.clear}
              aria-label="지우기"
              onClick={() => setName("")}
            >
              <IconProfileClose />
            </button>
          )}
        </div>
        <p className={styles.count}>
          {name.length}/{MAX_LENGTH}
        </p>
      </form>
    </BottomSheet>
  );
};
