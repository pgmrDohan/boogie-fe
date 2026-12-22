import {useState} from "react";
import {useNavigate, useParams} from "react-router";

import {isHttpError} from "@/api/client";
import {
  useScrapbookByIdQuery,
  useScrapbookCoverQuery,
  useUpdateScrapbookMutation,
  useUploadScrapbookCoverMutation,
} from "@/api/scrap";
import {
  CountedField,
  type CoverOption,
  CoverOptions,
  Header,
  ImageCropper,
  toApiCoverType,
  toCoverOption,
  useDialog,
} from "@/components";
import {useCoverImage} from "@/hooks";
import {normalizeImageUrl} from "@/utils";

import styles from "./index.module.scss";

export default function ScrapbookEdit() {
  const {scrapbookId = ""} = useParams();
  const navigate = useNavigate();
  const dialog = useDialog();
  const {data: scrapbook} = useScrapbookByIdQuery({id: scrapbookId});
  const {data: scrapbookCover, refetch: refetchCover} = useScrapbookCoverQuery({
    id: scrapbookId,
  });
  const updateScrapbookMutation = useUpdateScrapbookMutation();
  const uploadScrapbookCoverMutation = useUploadScrapbookCoverMutation();
  const coverImage = useCoverImage();

  // Untouched fields follow the server data; edits are kept as drafts.
  const [nameDraft, setNameDraft] = useState<string>();
  const [descriptionDraft, setDescriptionDraft] = useState<string>();
  const [coverOptionDraft, setCoverOptionDraft] = useState<CoverOption>();
  const [isSaving, setIsSaving] = useState(false);

  const name = nameDraft ?? scrapbook?.name ?? "";
  const description = descriptionDraft ?? scrapbook?.description ?? "";
  const coverOption =
    coverOptionDraft ??
    (scrapbook ? toCoverOption(scrapbook.coverType ?? 1) : "grid");

  const singleImage =
    coverImage.previewUrl ??
    normalizeImageUrl(scrapbookCover?.coverImage) ??
    normalizeImageUrl(scrapbookCover?.topTextCovers?.[0]);
  const gridImages = (scrapbookCover?.topTextCovers ?? [])
    .slice(0, 4)
    .map((cover) => normalizeImageUrl(cover));

  const selectCoverOption = (option: CoverOption) => {
    setCoverOptionDraft(option);
    // Leaving the single-image option drops a newly picked image.
    if (option !== "single") coverImage.clear();
  };

  const pickCoverImage = () => {
    selectCoverOption("single");
    coverImage.pick();
  };

  const save = async () => {
    setIsSaving(true);
    try {
      await updateScrapbookMutation.mutateAsync({
        id: scrapbookId,
        name: name.trim(),
        description: description.trim(),
        coverType: toApiCoverType(coverOption, !!coverImage.blob),
      });
      // The update can overwrite the cover, so the new image goes up last.
      if (coverOption === "single" && coverImage.blob) {
        await uploadScrapbookCoverMutation.mutateAsync({
          id: scrapbookId,
          file: coverImage.blob,
        });
      }
      await refetchCover();
      navigate(-1);
    } catch (error) {
      setIsSaving(false);
      const message = isHttpError(error) ? error.serverMessage : "";
      await dialog.alert(
        message || "스크랩북 저장 중 문제가 발생했습니다.",
        "오류",
      );
    }
  };

  return (
    <>
      <Header
        title="스크랩북 편집"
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
      <main className={styles.content}>
        <CoverOptions
          selected={coverOption}
          onSelect={selectCoverOption}
          image={singleImage}
          gridImages={gridImages}
          onPickImage={pickCoverImage}
        />
        <div className={styles.form}>
          <CountedField
            label="스크랩북명"
            placeholder="스크랩북명을 입력하세요"
            value={name}
            onChange={setNameDraft}
            maxLength={8}
          />
          <CountedField
            label="스크랩북 설명"
            placeholder="문장은 그대로"
            value={description}
            onChange={setDescriptionDraft}
            maxLength={100}
            multiline
          />
        </div>
      </main>
      <ImageCropper
        file={coverImage.file}
        onCancel={coverImage.cancelCrop}
        onComplete={coverImage.setCropped}
      />
    </>
  );
}
