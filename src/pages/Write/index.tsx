import {useEffect, useRef, useState} from "react";
import {useLocation, useNavigate, useSearchParams} from "react-router";

import {useTextByIdQuery, useUploadTextImageMutation} from "@/api/article";
import {type Catalog, useCatalogsQuery} from "@/api/catalog";
import {useAttachedContentQuery, useAttachedPlaceQuery} from "@/api/external";
import {useGgByIdQuery} from "@/api/gg";
import {useUserInfoQuery} from "@/api/user";
import {IconDown, IconLocation, IconMail, IconXCircle} from "@/assets/icons";
import {Header, TextCover} from "@/components";
import {useWriteDraft} from "@/hooks";
import {
  coverFromArticle,
  getDraft,
  getTempSavedArticles,
  pickImageFile,
  saveTempSavedArticle,
  tempSavedToDraft,
  type WriteDraft,
} from "@/utils";

import {
  ArticleEditor,
  type ArticleEditorHandle,
} from "./components/ArticleEditor";
import {EMPTY_FORMATS, type EditorFormats} from "./components/editorCommands";
import {EditorToolbar} from "./components/EditorToolbar";
import {PublishSettingsSheet} from "./components/PublishSettingsSheet";
import styles from "./index.module.scss";

const catalogIdOf = (catalog?: Catalog) => catalog?._id || catalog?.id || null;

// /write (?edit=<articleId>, ?from=<articleId>, ?draft=<tempDraftId>, ?gg=<ggId>)
export default function Write() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [draft, update, reset] = useWriteDraft();
  const editorRef = useRef<ArticleEditorHandle>(null);
  const [formats, setFormats] = useState<EditorFormats>(EMPTY_FORMATS);
  const [editorFocused, setEditorFocused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const uploadImage = useUploadTextImageMutation();
  const {data: catalogs} = useCatalogsQuery();
  const {data: userInfo} = useUserInfoQuery();

  // The draft belongs to one history entry of /write. Returning from a
  // sub-page (or reloading) keeps it; a new visit starts a fresh one.
  const isCurrent = draft.entryKey === location.key;
  const ggParam = searchParams.get("gg");

  useEffect(() => {
    if (getDraft().entryKey === location.key) return;
    const draftId = searchParams.get("draft");
    const saved = draftId
      ? getTempSavedArticles().find((item) => item.id === draftId)
      : undefined;
    reset({
      entryKey: location.key,
      fromArticleId: searchParams.get("from"),
      editArticleId: searchParams.get("edit"),
      // 검색 허용 starts from the account's search setting.
      allowSearch: userInfo?.allowSearch ?? true,
      ...(saved ? tempSavedToDraft(saved) : {}),
    });
  }, [location.key, searchParams, reset, userInfo?.allowSearch]);

  // ?edit: fill the draft from the article once.
  const needsEditPrefill =
    isCurrent && !!draft.editArticleId && !draft.editRefs;
  const {data: editArticle} = useTextByIdQuery(
    draft.editArticleId ?? undefined,
    {enabled: needsEditPrefill},
  );
  useEffect(() => {
    const page = editArticle?.Page;
    if (!needsEditPrefill || !page) return;
    update((current) => ({
      title: page.title === "제목 없음" ? "" : page.title,
      html: page.html,
      text: page.text,
      exposure: page.exposure,
      allowComment: page.allowComment,
      allowSearch: page.allowSearch,
      catalogId: page.selectedList || current.catalogId,
      cover: page.cover ? coverFromArticle(page.cover) : null,
      editRefs: {
        googlePlaceId: page.googlePlaceId ?? undefined,
        isbn: page.isbn ?? undefined,
        tmdbId: page.tmdbId ?? undefined,
      },
    }));
    editorRef.current?.setHTML(page.html);
  }, [needsEditPrefill, editArticle, update]);

  // Editing: show the place / book / movie already attached, so it can be
  // seen and removed. They are filled in once, and the id fallback is dropped
  // so removing one really removes it on save.
  const refs = isCurrent ? draft.editRefs : null;
  const {data: attachedPlace} = useAttachedPlaceQuery(refs?.googlePlaceId);
  const {data: attachedContent} = useAttachedContentQuery({
    isbn: refs?.isbn,
    tmdbId: refs?.tmdbId,
  });
  useEffect(() => {
    const current = getDraft();
    if (!current.editRefs) return;
    const {googlePlaceId, isbn, tmdbId} = current.editRefs;
    const patch: Partial<WriteDraft> = {};
    if (googlePlaceId && attachedPlace && !current.location)
      patch.location = {...attachedPlace, googlePlaceId};
    if ((isbn || tmdbId) && attachedContent && !current.content)
      patch.content = {...attachedContent, isbn, tmdbId};
    if (!patch.location && !patch.content) return;
    update({
      ...patch,
      editRefs: {
        googlePlaceId: patch.location ? undefined : googlePlaceId,
        isbn: patch.content ? undefined : isbn,
        tmdbId: patch.content ? undefined : tmdbId,
      },
    });
  }, [attachedPlace, attachedContent, update]);

  // ?gg: the writing material shown above the editor and sent on publish.
  const {data: gg} = useGgByIdQuery(ggParam ?? "", isCurrent && !draft.gg);
  useEffect(() => {
    if (!isCurrent || !gg || !ggParam || getDraft().gg) return;
    update({
      gg: {
        id: gg.id || gg._id || ggParam,
        theme: gg.theme,
        title: gg.title,
        description: gg.description,
      },
    });
  }, [isCurrent, gg, ggParam, update]);

  // ?from: a reply ("여운") to another article.
  const {data: fromArticle} = useTextByIdQuery(
    draft.fromArticleId ?? undefined,
  );
  const fromArticleTitle = fromArticle?.Page?.title;

  // Default to the first catalog when none (or an unknown one) is selected.
  useEffect(() => {
    if (!isCurrent || !catalogs) return;
    const selected = getDraft().catalogId;
    if (
      selected &&
      catalogs.some((catalog) => catalogIdOf(catalog) === selected)
    )
      return;
    const first = catalogIdOf(catalogs[0]);
    if (first !== selected) update({catalogId: first});
  }, [isCurrent, catalogs, draft.catalogId, update]);

  const currentCatalog = catalogs?.find(
    (catalog) => catalogIdOf(catalog) === draft.catalogId,
  );
  const catalogName = currentCatalog?.title || currentCatalog?.name || "전체";
  const isSubmitDisabled = !draft.title.trim() || !draft.text.trim();

  const syncContent = () => {
    const editor = editorRef.current;
    if (editor) update({html: editor.getHTML(), text: editor.getText()});
  };

  const handleSave = () => {
    syncContent();
    navigate("/write/cover");
  };

  const handleTempSave = () => {
    const editor = editorRef.current;
    if (!editor) return;
    saveTempSavedArticle({
      title: draft.title,
      html: editor.getHTML(),
      text: editor.getText(),
    });
  };

  const handlePickImage = async () => {
    const file = await pickImageFile();
    if (!file) return;
    try {
      const url = await uploadImage.mutateAsync(file);
      editorRef.current?.insertImage(url);
    } catch {
      // 이미지 업로드 실패 시 조용히 무시
    }
  };

  const hasAttachments = !!(
    draft.location ||
    draft.content ||
    draft.gg ||
    (draft.fromArticleId && fromArticleTitle)
  );

  return (
    <div className={styles.page}>
      <Header
        title={
          <button
            type="button"
            className={styles.catalogButton}
            onClick={() => setSettingsOpen(true)}
          >
            {catalogName}
            <IconDown className={styles.downIcon} />
          </button>
        }
        right={
          <button
            type="button"
            className={styles.done}
            disabled={isSubmitDisabled}
            onClick={handleSave}
          >
            완료
          </button>
        }
      />

      <div className={styles.titleField}>
        <input
          className={styles.titleInput}
          autoFocus
          maxLength={50}
          value={draft.title}
          onChange={(event) => update({title: event.target.value})}
          placeholder="제목을 입력해주세요"
          aria-label="제목"
        />
      </div>

      {hasAttachments && (
        <div className={styles.attachments}>
          {draft.gg && (
            <blockquote className={styles.ggQuote}>
              <p>{draft.gg.title}</p>
              <p>{draft.gg.description}</p>
            </blockquote>
          )}
          {draft.fromArticleId && fromArticleTitle && (
            <div className={styles.attachmentRow}>
              <div className={styles.fromArticle}>
                <span className={styles.fromBadge}>
                  <IconMail className={styles.mailIcon} />
                  From
                </span>
                <span className={styles.fromTitle}>{fromArticleTitle}</span>
              </div>
              <button
                type="button"
                className={styles.removeButton}
                aria-label="여운 연결 해제"
                onClick={() => update({fromArticleId: null})}
              >
                <IconXCircle />
              </button>
            </div>
          )}
          {draft.location && (
            <div className={`${styles.attachmentRow} ${styles.locationRow}`}>
              <div className={styles.location}>
                <IconLocation className={styles.locationIcon} />
                <span className={styles.locationName}>
                  {draft.location.name}
                </span>
              </div>
              <button
                type="button"
                className={styles.removeButton}
                aria-label="장소 삭제"
                onClick={() => update({location: null})}
              >
                <IconXCircle />
              </button>
            </div>
          )}
          {draft.content && (
            <div className={styles.attachmentRow}>
              <div className={styles.contentCard}>
                <TextCover
                  image={draft.content.image}
                  className={styles.contentThumbnail}
                />
                <div className={styles.contentInfo}>
                  <p className={styles.contentTitle}>{draft.content.title}</p>
                  <p className={styles.contentMeta}>
                    <span>{draft.content.type}</span>
                    {!!draft.content.author && (
                      <span>{draft.content.author}</span>
                    )}
                    {!!draft.content.year && <span>{draft.content.year}</span>}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className={styles.removeButton}
                aria-label="글감 삭제"
                onClick={() => update({content: null})}
              >
                <IconXCircle />
              </button>
            </div>
          )}
        </div>
      )}

      {isCurrent && (
        <ArticleEditor
          key={draft.entryKey}
          ref={editorRef}
          className={styles.editor}
          initialHtml={draft.html}
          placeholder="무엇이든 써보세요"
          onChange={({html, text}) => update({html, text})}
          onFormatsChange={setFormats}
          onFocusChange={setEditorFocused}
        />
      )}

      <EditorToolbar
        focused={editorFocused}
        formats={formats}
        onPickImage={handlePickImage}
        onBold={() => editorRef.current?.toggleBold()}
        onItalic={() => editorRef.current?.toggleItalic()}
        onBlockType={(tag) => editorRef.current?.setBlockType(tag)}
        onFont={(font) => editorRef.current?.setFont(font)}
        onQuote={() => editorRef.current?.toggleBlockquote()}
        onTempSave={handleTempSave}
        onDismissKeyboard={() => editorRef.current?.blur()}
      />

      <PublishSettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        catalogName={catalogName}
        exposure={draft.exposure}
        onExposureChange={(exposure) => update({exposure})}
        allowComment={draft.allowComment}
        onAllowCommentChange={(allowComment) => update({allowComment})}
        allowSearch={draft.allowSearch}
        onAllowSearchChange={(allowSearch) => update({allowSearch})}
      />
    </div>
  );
}
