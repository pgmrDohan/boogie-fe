import {type CSSProperties, useEffect, useState} from "react";
import {useNavigate} from "react-router";

import {
  type ArticleCover as ArticleCoverData,
  usePostArticleMutation,
  useUpdateArticleMutation,
  useUploadTextImageMutation,
} from "@/api/article";
import {IconCamera, IconCheck, IconPointer, IconPolygon} from "@/assets/icons";
import {BottomSheet, Header} from "@/components";
import {useWriteDraft} from "@/hooks";
import {
  type CoverFilter,
  type DraftCover,
  firstImageSrc,
  leaveWriteFlow,
  normalizeImageUrl,
  pickImageFile,
  resetDraft,
} from "@/utils";

import {ColorPalette, HuePicker} from "./components/ColorPanel";
import {SheetHeader} from "./components/SheetHeader";
import styles from "./index.module.scss";
import {COVER_COLOR_DEFAULT, COVER_FONTS, TITLE_COLOR_DEFAULT} from "./palette";

const IMAGE_FILTERS: {key: CoverFilter; label: string}[] = [
  {key: "none", label: "원본"},
  {key: "light", label: "연하게"},
  {key: "blur", label: "블러"},
  {key: "blackwhite", label: "흑백"},
];

const Y_POSITIONS: {value: DraftCover["yPos"]; label: string}[] = [
  {value: "UP", label: "위"},
  {value: "MIDDLE", label: "가운데"},
  {value: "DOWN", label: "아래"},
];

const X_POSITIONS: {value: DraftCover["xPos"]; label: string}[] = [
  {value: "LEFT", label: "왼쪽"},
  {value: "MIDDLE", label: "가운데"},
  {value: "RIGHT", label: "오른쪽"},
];

const defaultCover = (image?: string): DraftCover => ({
  type: image ? "image" : "color",
  image,
  color: COVER_COLOR_DEFAULT,
  xPos: "MIDDLE",
  yPos: "DOWN",
  filter: "none",
  fontFamily: "Pretendard",
  titleColor: null,
});

type TextPanel = "menu" | "align" | "font" | "color";
type PickedImage = {file: File; url: string};

// /write/cover
export default function ArticleCover() {
  const navigate = useNavigate();
  const [draft, update] = useWriteDraft();
  const postArticle = usePostArticleMutation();
  const updateArticle = useUpdateArticleMutation();
  const uploadImage = useUploadTextImageMutation();

  const articleImage = firstImageSrc(draft.html);
  const cover = draft.cover ?? defaultCover(articleImage);
  const setCover = (patch: Partial<DraftCover>) =>
    update((current) => ({
      cover: {...(current.cover ?? defaultCover(articleImage)), ...patch},
    }));

  // A newly picked file is only uploaded on publish.
  const [picked, setPicked] = useState<PickedImage | null>(null);
  useEffect(() => {
    if (!picked) return;
    return () => URL.revokeObjectURL(picked.url);
  }, [picked]);
  const coverImage = picked?.url ?? normalizeImageUrl(cover.image);

  const [sheet, setSheet] = useState<"text" | "cover" | null>(null);
  const [textPanel, setTextPanel] = useState<TextPanel>("menu");
  const [textPickerOpen, setTextPickerOpen] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [recentCoverColor, setRecentCoverColor] = useState<string | null>(null);
  const [recentTitleColor, setRecentTitleColor] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const titleColor = cover.titleColor ?? TITLE_COLOR_DEFAULT;
  const coverColor = cover.color || COVER_COLOR_DEFAULT;

  const openTextSheet = () => {
    setTextPanel("menu");
    setTextPickerOpen(false);
    setSheet("text");
  };

  const openCoverSheet = () => {
    setCoverPickerOpen(false);
    setSheet("cover");
  };

  const pickCoverImage = async () => {
    const file = await pickImageFile();
    if (!file) return;
    setPicked({file, url: URL.createObjectURL(file)});
    setCover({type: "image", filter: "none"});
  };

  const handleImageButton = () => {
    if (cover.type === "image" || !coverImage) void pickCoverImage();
    else setCover({type: "image"});
  };

  const handlePublish = async () => {
    if (isPublishing) return;
    setIsPublishing(true);
    try {
      let uploadedCoverImage: string | undefined;
      if (cover.type === "image") {
        uploadedCoverImage = picked
          ? await uploadImage.mutateAsync(picked.file)
          : cover.image;
      }
      const articleCover: ArticleCoverData = {
        "image": uploadedCoverImage,
        "x_pos": cover.xPos,
        "y_pos": cover.yPos,
        "color": coverColor,
        "filter": cover.filter,
        "text-family": cover.fontFamily,
      };
      const article = {
        title: draft.title,
        exposure: draft.exposure,
        allowComment: draft.allowComment,
        allowSearch: draft.allowSearch,
        selectedList: draft.catalogId ?? "",
        html: draft.html,
        text: draft.text,
        image: uploadedCoverImage ?? articleImage,
        googlePlaceId:
          draft.location?.googlePlaceId ?? draft.editRefs?.googlePlaceId,
        tmdbId: draft.content?.tmdbId ?? draft.editRefs?.tmdbId,
        isbn: draft.content?.isbn ?? draft.editRefs?.isbn,
        cover: articleCover,
      };

      if (draft.editArticleId) {
        await updateArticle.mutateAsync({id: draft.editArticleId, ...article});
      } else {
        await postArticle.mutateAsync({
          ...article,
          fromArticleId: draft.fromArticleId ?? undefined,
          writingContent: draft.gg
            ? {
                ggId: draft.gg.id,
                ggTheme: draft.gg.theme,
                ggTitle: draft.gg.title,
                ggDescription: draft.gg.description,
              }
            : undefined,
        });
      }
      leaveWriteFlow(navigate);
      resetDraft();
    } catch {
      // 발행 실패 시 조용히 무시 (RN과 동일)
      setIsPublishing(false);
    }
  };

  const coverStyle = {
    "--cover-color": coverColor,
    "--title-color": titleColor,
  } as CSSProperties;

  return (
    <>
      <Header
        title="표지 설정"
        right={
          <button
            type="button"
            className={styles.publish}
            disabled={isPublishing}
            onClick={handlePublish}
          >
            {draft.editArticleId ? "저장" : "발행"}
          </button>
        }
      />
      <main className={styles.content} style={coverStyle}>
        <div className={styles.preview} data-x={cover.xPos} data-y={cover.yPos}>
          {cover.type === "color" ? (
            <button
              type="button"
              className={styles.background}
              aria-label="배경색 설정"
              onClick={openCoverSheet}
            />
          ) : (
            coverImage && (
              <div className={styles.background} data-filter={cover.filter}>
                <img src={coverImage} alt="" decoding="async" />
              </div>
            )
          )}
          <button
            type="button"
            className={styles.coverTitle}
            data-font={cover.fontFamily}
            onClick={openTextSheet}
          >
            {draft.title}
          </button>
        </div>

        <div className={styles.coverTypes}>
          <div className={styles.coverType}>
            {cover.type === "color" && (
              <IconPolygon className={styles.indicator} />
            )}
            <button
              type="button"
              className={styles.coverTypeButton}
              aria-label="단색 표지"
              aria-pressed={cover.type === "color"}
              onClick={() => setCover({type: "color"})}
            />
          </div>
          <div className={styles.coverType}>
            {cover.type === "image" && (
              <IconPolygon className={styles.indicator} />
            )}
            <button
              type="button"
              className={`${styles.coverTypeButton} ${styles.imageTypeButton}`}
              aria-label="이미지 표지"
              aria-pressed={cover.type === "image"}
              onClick={handleImageButton}
            >
              {coverImage && <img src={coverImage} alt="" decoding="async" />}
              <IconCamera className={styles.cameraIcon} />
            </button>
          </div>
        </div>

        {cover.type === "image" && coverImage ? (
          <ul className={styles.filters}>
            {IMAGE_FILTERS.map(({key, label}) => (
              <li key={key}>
                <button
                  type="button"
                  className={styles.filter}
                  aria-pressed={cover.filter === key}
                  onClick={() => setCover({filter: key})}
                >
                  <span className={styles.filterThumbnail} data-filter={key}>
                    <img src={coverImage} alt="" decoding="async" />
                    {cover.filter === key && (
                      <span className={styles.filterSelected}>
                        <IconCheck />
                      </span>
                    )}
                  </span>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.hint}>
            <IconPointer className={styles.pointerIcon} />
            이미지나 텍스트를 클릭해 보세요
          </p>
        )}
      </main>

      <BottomSheet open={sheet === "text"} onClose={() => setSheet(null)}>
        {textPanel === "menu" && (
          <>
            <SheetHeader title="텍스트 설정" onClose={() => setSheet(null)} />
            <ul className={styles.menu}>
              <li>
                <button
                  type="button"
                  className={styles.menuItem}
                  onClick={() => setTextPanel("align")}
                >
                  배치 변경
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.menuItem}
                  onClick={() => setTextPanel("font")}
                >
                  서체
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={styles.menuItem}
                  onClick={() => setTextPanel("color")}
                >
                  색상
                </button>
              </li>
            </ul>
          </>
        )}
        {textPanel === "align" && (
          <>
            <SheetHeader
              title="텍스트 배치 변경"
              onBack={() => setTextPanel("menu")}
            />
            <div
              className={styles.alignGrid}
              role="radiogroup"
              aria-label="텍스트 배치"
            >
              {Y_POSITIONS.map((y) =>
                X_POSITIONS.map((x) => (
                  <button
                    key={`${y.value}-${x.value}`}
                    type="button"
                    role="radio"
                    className={styles.alignCell}
                    aria-label={`${y.label} ${x.label}`}
                    aria-checked={
                      cover.xPos === x.value && cover.yPos === y.value
                    }
                    onClick={() => setCover({xPos: x.value, yPos: y.value})}
                  />
                )),
              )}
            </div>
          </>
        )}
        {textPanel === "font" && (
          <>
            <SheetHeader
              title="텍스트 서체"
              onBack={() => setTextPanel("menu")}
            />
            <ul className={styles.menu}>
              {COVER_FONTS.map(({value, label}) => (
                <li key={value}>
                  <button
                    type="button"
                    className={`${styles.menuItem} ${styles.fontItem}`}
                    data-font={value}
                    aria-pressed={cover.fontFamily === value}
                    onClick={() => setCover({fontFamily: value})}
                  >
                    {label}
                    {cover.fontFamily === value && (
                      <IconCheck className={styles.checkIcon} />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {textPanel === "color" && (
          <>
            <SheetHeader
              title="텍스트 색상"
              onBack={() =>
                textPickerOpen ? setTextPickerOpen(false) : setTextPanel("menu")
              }
            />
            {textPickerOpen ? (
              <HuePicker
                value={titleColor}
                onChange={(color) => setCover({titleColor: color})}
              />
            ) : (
              <ColorPalette
                value={titleColor}
                recent={recentTitleColor}
                onPick={(color) => {
                  setRecentTitleColor(titleColor);
                  setCover({titleColor: color});
                }}
                onOpenPicker={() => {
                  setRecentTitleColor(titleColor);
                  setTextPickerOpen(true);
                }}
              />
            )}
          </>
        )}
      </BottomSheet>

      <BottomSheet open={sheet === "cover"} onClose={() => setSheet(null)}>
        {coverPickerOpen ? (
          <>
            <SheetHeader
              title="색상 선택"
              onBack={() => setCoverPickerOpen(false)}
            />
            <HuePicker
              value={coverColor}
              onChange={(color) => setCover({color})}
            />
          </>
        ) : (
          <>
            <SheetHeader title="배경색 설정" onClose={() => setSheet(null)} />
            <ColorPalette
              value={coverColor}
              recent={recentCoverColor}
              onPick={(color) => {
                setRecentCoverColor(coverColor);
                setCover({color});
              }}
              onOpenPicker={() => {
                setRecentCoverColor(coverColor);
                setCoverPickerOpen(true);
              }}
            />
          </>
        )}
      </BottomSheet>
    </>
  );
}
