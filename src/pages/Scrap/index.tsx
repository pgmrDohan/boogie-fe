import {type FormEvent, useMemo, useState} from "react";
import {Link, useNavigate} from "react-router";

import {
  useAddTextToScrapbookMutation,
  useCreateScrapbookMutation,
  useRemoveTextFromScrapbookMutation,
  useScrapbookCoversQuery,
  useScrappedTextsQuery,
  useUserScrapbooksQuery,
} from "@/api/scrap";
import {
  IconClose,
  IconPlusSmall,
  IconProfileClose,
  IconProfilePlus,
  IconProfileSwap,
} from "@/assets/icons";
import {ImageSearchEmpty} from "@/assets/images";
import {
  BottomSheet,
  CoverArt,
  Header,
  Tabs,
  Toast,
  useDialog,
} from "@/components";
import {useToast} from "@/hooks";
import {formatDate, normalizeImageUrl, scrapbookOrder} from "@/utils";

import {ScrapCard, type ScrapPost} from "./components/ScrapCard";
import styles from "./index.module.scss";

const TABS = [
  {key: "all", label: "전체 글"},
  {key: "scrapbook", label: "스크랩북"},
] as const;

const NAME_MAX_LENGTH = 8;

export default function Scrap() {
  const navigate = useNavigate();
  const dialog = useDialog();
  const {message: toastMessage, showToast} = useToast(3000);

  const {data: scrapbooksData = []} = useUserScrapbooksQuery();
  const scrapbooks = useMemo(
    () => scrapbookOrder.sort(scrapbooksData),
    [scrapbooksData],
  );
  const {coverMap} = useScrapbookCoversQuery(
    scrapbooks.map((scrapbook) => scrapbook.id),
  );
  const createScrapbook = useCreateScrapbookMutation();
  const addText = useAddTextToScrapbookMutation();
  const removeText = useRemoveTextFromScrapbookMutation();

  // 전체 글: every text in any scrapbook.
  const {data: scrapped} = useScrappedTextsQuery(
    scrapbooks.map((scrapbook) => scrapbook.id),
  );
  const posts: ScrapPost[] = scrapped.map(({text}) => ({
    id: text.id,
    title: text.title,
    date: formatDate(text.generatedDate),
    stars: text.shine ?? 0,
    image: normalizeImageUrl(text.image),
  }));
  const scrapbooksOf = (textId: string) =>
    scrapped.find((entry) => entry.text.id === textId)?.scrapbookIds ?? [];
  const isSaving = addText.isPending || removeText.isPending;

  const [tabIndex, setTabIndex] = useState(0);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const isAllTab = TABS[tabIndex].key === "all";
  const hasSelection = selectedIds.length > 0;
  const trimmedName = newName.trim();

  const exitEditMode = () => {
    setIsEditMode(false);
    setSelectedIds([]);
  };

  const handleTabChange = (index: number) => {
    setTabIndex(index);
    exitEditMode();
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleScrapCancel = async () => {
    const confirmed = await dialog.confirm({
      title: `선택한 ${selectedIds.length}개의 글을 스크랩 취소하시겠습니까?`,
      message: "모든 스크랩북에서 삭제됩니다.",
      cancelText: "취소",
      confirmText: "확인",
    });
    if (!confirmed) return;
    try {
      // Taken out of every scrapbook that holds it.
      await Promise.all(
        selectedIds.flatMap((textId) =>
          scrapbooksOf(textId).map((scrapbookId) =>
            removeText.mutateAsync({scrapbookId, textId}),
          ),
        ),
      );
      showToast("스크랩 취소되었습니다");
      exitEditMode();
    } catch {
      await dialog.alert("스크랩 취소 중 문제가 발생했어요.", "오류");
    }
  };

  const handleSelectScrapbook = async (scrapbookId: string, name: string) => {
    setIsPickerOpen(false);
    try {
      await Promise.all(
        selectedIds
          .filter((textId) => !scrapbooksOf(textId).includes(scrapbookId))
          .map((textId) => addText.mutateAsync({scrapbookId, textId})),
      );
      showToast(`${name}에 저장되었습니다`);
      exitEditMode();
    } catch {
      await dialog.alert("스크랩북에 저장하지 못했어요.", "오류");
    }
  };

  const closeAddSheet = () => {
    setIsAddOpen(false);
    setNewName("");
  };

  const handleCreateScrapbook = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmedName) return;
    createScrapbook.mutate(
      {name: trimmedName, coverType: 1, isPublic: false},
      {
        onSuccess: (data) => {
          closeAddSheet();
          navigate(`/scrapbooks/${data.id}`);
        },
      },
    );
  };

  return (
    <div
      className={isEditMode ? `${styles.page} ${styles.editing}` : styles.page}
    >
      <Header
        title="스크랩"
        right={
          isAllTab && (
            <button
              type="button"
              className={
                isEditMode
                  ? `${styles.editButton} ${styles.active}`
                  : styles.editButton
              }
              onClick={() =>
                isEditMode ? exitEditMode() : setIsEditMode(true)
              }
            >
              {isEditMode ? "완료" : "편집"}
            </button>
          )
        }
      />
      <Tabs
        tabs={TABS}
        index={tabIndex}
        onIndexChange={handleTabChange}
        className={styles.tabs}
      />

      {isAllTab ? (
        posts.length === 0 ? (
          <div className={styles.empty}>
            <img className={styles.emptyImage} src={ImageSearchEmpty} alt="" />
            <p className={styles.emptyTitle}>스크랩한 글이 없습니다</p>
            <p className={styles.emptyDescription}>
              다시 읽고 싶은 글을 스크랩 해보세요.
            </p>
            <Link to="/feed" className={styles.emptyButton}>
              글 보러가기
            </Link>
          </div>
        ) : (
          <ul className={styles.postGrid}>
            {posts.map((post) => (
              <li key={post.id}>
                <ScrapCard
                  post={post}
                  isEditMode={isEditMode}
                  isSelected={selectedIds.includes(post.id)}
                  onToggleSelect={handleToggleSelect}
                />
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          <div className={styles.toolbar}>
            <button
              type="button"
              className={styles.toolbarButton}
              aria-label="스크랩북 추가"
              onClick={() => setIsAddOpen(true)}
            >
              <IconProfilePlus />
            </button>
            <Link
              to="/scrapbooks/order"
              className={styles.toolbarButton}
              aria-label="스크랩북 순서 변경"
            >
              <IconProfileSwap />
            </Link>
          </div>
          <ul className={styles.scrapbookGrid}>
            {scrapbooks.map((scrapbook) => (
              <li key={scrapbook.id}>
                <Link
                  to={`/scrapbooks/${scrapbook.id}`}
                  className={styles.scrapbook}
                >
                  <CoverArt
                    cover={coverMap[scrapbook.id]}
                    className={styles.scrapbookCover}
                  />
                  <span className={styles.scrapbookName}>{scrapbook.name}</span>
                  <span className={styles.scrapbookCount}>
                    {scrapbook.textCount}글
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {isEditMode && (
        <div className={styles.actionBar}>
          <button
            type="button"
            className={styles.actionButton}
            disabled={!hasSelection || isSaving}
            onClick={handleScrapCancel}
          >
            스크랩 취소
          </button>
          <button
            type="button"
            className={styles.actionButton}
            disabled={!hasSelection || isSaving}
            onClick={() => setIsPickerOpen(true)}
          >
            스크랩북 이동
          </button>
        </div>
      )}

      <Toast message={toastMessage} />

      <BottomSheet open={isAddOpen} onClose={closeAddSheet}>
        <form className={styles.addForm} onSubmit={handleCreateScrapbook}>
          <div className={styles.nameField}>
            <input
              className={styles.nameInput}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="스크랩북 이름을 입력하세요"
              aria-label="스크랩북 이름"
              maxLength={NAME_MAX_LENGTH}
              autoFocus
            />
            {newName.length > 0 && (
              <button
                type="button"
                className={styles.clearButton}
                aria-label="이름 지우기"
                onClick={() => setNewName("")}
              >
                <IconProfileClose />
              </button>
            )}
          </div>
          <p className={styles.nameCount}>
            {newName.length}/{NAME_MAX_LENGTH}
          </p>
          <button
            type="submit"
            className={styles.submitButton}
            disabled={!trimmedName || createScrapbook.isPending}
          >
            확인
          </button>
        </form>
      </BottomSheet>

      <BottomSheet
        open={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        title="저장할 스크랩북"
        className={styles.pickerSheet}
      >
        <button
          type="button"
          className={styles.pickerClose}
          aria-label="닫기"
          onClick={() => setIsPickerOpen(false)}
        >
          <IconClose />
        </button>
        <div className={styles.picker}>
          <button
            type="button"
            className={styles.addListButton}
            onClick={() => {
              setIsPickerOpen(false);
              setIsAddOpen(true);
            }}
          >
            <IconPlusSmall className={styles.addListIcon} aria-hidden />
            스크랩북 추가하기
          </button>
          <ul className={styles.pickerList}>
            {scrapbooks.map((scrapbook) => (
              <li key={scrapbook.id}>
                <button
                  type="button"
                  className={styles.pickerItem}
                  onClick={() =>
                    handleSelectScrapbook(scrapbook.id, scrapbook.name)
                  }
                >
                  <CoverArt
                    cover={coverMap[scrapbook.id]}
                    className={styles.pickerThumbnail}
                  />
                  <span className={styles.pickerName}>
                    {scrapbook.name}{" "}
                    <span className={styles.pickerCount}>
                      ({scrapbook.textCount})
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </BottomSheet>
    </div>
  );
}
