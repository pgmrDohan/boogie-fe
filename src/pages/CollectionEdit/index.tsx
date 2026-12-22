import {useState} from "react";
import {useNavigate, useParams} from "react-router";

import {
  useCatalogByIdQuery,
  useCatalogCoverQuery,
  useUpdateCatalogMutation,
  useUploadCatalogCoverMutation,
} from "@/api/catalog";
import {isHttpError} from "@/api/client";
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

const isDefined = (value?: string): value is string => !!value;

// /collections/new and /collections/:catalogId/edit
export default function CollectionEdit() {
  const {catalogId = ""} = useParams();
  const navigate = useNavigate();
  const dialog = useDialog();
  const {data: catalog} = useCatalogByIdQuery({id: catalogId});
  const {data: catalogCover, refetch: refetchCatalogCover} =
    useCatalogCoverQuery({id: catalogId});
  const updateCatalogMutation = useUpdateCatalogMutation();
  const uploadCatalogCoverMutation = useUploadCatalogCoverMutation();
  const coverImage = useCoverImage();

  // Untouched fields follow the server data; edits are kept as drafts.
  const [nameDraft, setNameDraft] = useState<string>();
  const [descriptionDraft, setDescriptionDraft] = useState<string>();
  const [coverOptionDraft, setCoverOptionDraft] = useState<CoverOption>();
  const [isSaving, setIsSaving] = useState(false);

  const name = nameDraft ?? catalog?.name ?? catalog?.title ?? "";
  const description = descriptionDraft ?? catalog?.description ?? "";
  const coverOption =
    coverOptionDraft ??
    (catalog
      ? toCoverOption(catalogCover?.coverType ?? catalog.coverType)
      : "single");

  const textImages = (catalog?.texts ?? [])
    .map((text) => normalizeImageUrl(text.image))
    .filter(isDefined);
  const topTextCovers = (catalogCover?.topTextCovers ?? [])
    .map((cover) => normalizeImageUrl(cover))
    .filter(isDefined);
  const singleImage =
    coverImage.previewUrl ??
    normalizeImageUrl(catalogCover?.coverImage ?? catalog?.coverImage) ??
    topTextCovers[0] ??
    textImages[0];
  const gridImages = (
    topTextCovers.length > 0 ? topTextCovers : textImages
  ).slice(0, 4);

  const save = async () => {
    if (!catalogId) {
      await dialog.alert("수정할 목록을 찾을 수 없습니다.", "오류");
      return;
    }

    setIsSaving(true);
    try {
      await updateCatalogMutation.mutateAsync({
        id: catalogId,
        name: name.trim(),
        description: description.trim(),
        coverType: toApiCoverType(coverOption, !!coverImage.blob),
        coverImage: catalogCover?.coverImage ?? catalog?.coverImage ?? null,
        isPublic: catalog?.isPublic ?? false,
      });
      // The update can overwrite the cover, so the new image goes up last.
      if (coverOption === "single" && coverImage.blob) {
        await uploadCatalogCoverMutation.mutateAsync({
          id: catalogId,
          file: coverImage.blob,
        });
      }
      await refetchCatalogCover();
      navigate(-1);
    } catch (error) {
      setIsSaving(false);
      const message = isHttpError(error) ? error.serverMessage : "";
      await dialog.alert(
        message || "목록 저장 중 문제가 발생했습니다.",
        "오류",
      );
    }
  };

  return (
    <>
      <Header
        title="목록 편집"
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
          onSelect={setCoverOptionDraft}
          image={singleImage}
          gridImages={gridImages}
          onPickImage={coverImage.pick}
        />
        <div className={styles.form}>
          <CountedField
            label="목록명"
            placeholder="목록명을 입력하세요"
            value={name}
            onChange={setNameDraft}
            maxLength={8}
          />
          <CountedField
            label="목록 설명"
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
        onComplete={(blob) => {
          coverImage.setCropped(blob);
          setCoverOptionDraft("single");
        }}
      />
    </>
  );
}
