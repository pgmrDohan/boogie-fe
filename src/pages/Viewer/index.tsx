import {useEffect, useState} from "react";
import {useNavigate, useParams} from "react-router";

import {
  useDeleteTextMutation,
  useSearchTextsQuery,
  useTextByIdQuery,
} from "@/api/article";
import {
  useCatalogByIdQuery,
  useCatalogsContainingTextsQuery,
} from "@/api/catalog";
import {isHttpError} from "@/api/client";
import {useCreateReportMutation} from "@/api/report";
import {
  useBlockTextMutation,
  useBlockUserMutation,
  useFellowUserMutation,
  useUnfellowUserMutation,
  useUserInfoByIdQuery,
  useUserInfoQuery,
} from "@/api/user";
import {IconProfileEdit, IconProfileTrash, IconWarning} from "@/assets/icons";
import {
  ArticleHtml,
  CommentBottomsheet,
  type ContentBottomSheetId,
  type ContentMenuAction,
  MenuBottomsheet,
  ReportBottomsheet,
  ScrapBottomsheet,
  TextCover,
  Toast,
  useDialog,
} from "@/components";
import {useTextShine, useToast} from "@/hooks";
import {
  Events,
  fromNow,
  getExposureLabel,
  getGeneratedAt,
  getProfileName,
  getReadingTimeMinutes,
  isAnonymousExposure,
  normalizeImageUrl,
  resolvePureCoverBackground,
  track,
} from "@/utils";

import {ActionBar} from "./components/ActionBar";
import {AuthorCard} from "./components/AuthorCard";
import {FeedbackCta} from "./components/FeedbackCta";
import {type RecentPost, RecentPosts} from "./components/RecentPosts";
import {
  Recommendations,
  toRecommendationCard,
} from "./components/Recommendations";
import {ViewerAttachments} from "./components/ViewerAttachments";
import {ViewerHeader} from "./components/ViewerHeader";
import {ViewerHero} from "./components/ViewerHero";
import {useAttachedContentQuery, useAttachedPlaceQuery} from "@/api/external";

import styles from "./index.module.scss";

const UNCLASSIFIED_LABEL = "분류 중";

const errorMessage = (error: unknown, fallback: string) =>
  (isHttpError(error) && error.serverMessage) || fallback;

// Reading a text. The cover fills the screen behind a scroller: the title
// block sits over the cover and the article panel scrolls up over it, with
// scroll-snap deciding between "cover" and "article" (see index.module.scss).
export default function Viewer() {
  const {postId = ""} = useParams();
  const navigate = useNavigate();
  const dialog = useDialog();
  const {message: toastMessage, showToast} = useToast();
  const [sheet, setSheet] = useState<ContentBottomSheetId | null>(null);
  // Follow state from a mutation, until the refetched author catches up.
  const [followOverride, setFollowOverride] = useState<{
    authorId: string;
    value: boolean;
  } | null>(null);

  const {data: viewerData, isLoading, isError} = useTextByIdQuery(postId);
  const {data: me} = useUserInfoQuery();
  const page = viewerData?.Page;
  const isOwner = Boolean(viewerData?.owner);
  const authorId = page?.owner || "";
  const isAnonymousPost = isAnonymousExposure(page?.exposure);
  const currentLabel = page?.label?.trim();
  const hasLabel = Boolean(currentLabel && currentLabel !== UNCLASSIFIED_LABEL);

  const {data: fromArticle} = useTextByIdQuery(page?.from ?? undefined);
  const {data: place} = useAttachedPlaceQuery(page?.googlePlaceId);
  const {data: content} = useAttachedContentQuery({
    isbn: page?.isbn,
    tmdbId: page?.tmdbId,
  });
  const {data: authorInfo} = useUserInfoByIdQuery({
    id: authorId,
    enabled: Boolean(authorId) && !isOwner,
  });

  const {containingMap} = useCatalogsContainingTextsQuery([postId]);
  const currentCatalog = containingMap[postId]?.[0];
  // The text's own catalog (selectedList) wins over the first one holding it.
  const catalogId =
    page?.selectedList || currentCatalog?._id || currentCatalog?.id || "";
  const {data: catalogDetail} = useCatalogByIdQuery({
    id: catalogId,
    enabled: Boolean(catalogId),
  });
  const catalogName =
    catalogDetail?.title ||
    catalogDetail?.name ||
    currentCatalog?.title ||
    currentCatalog?.name ||
    "목록";
  const {data: sameLabelTexts} = useSearchTextsQuery(
    {sortBy: "latest", page: 1, limit: 20, q: "", label: currentLabel},
    {enabled: hasLabel},
  );

  const fellow = useFellowUserMutation();
  const unfellow = useUnfellowUserMutation();
  const createReport = useCreateReportMutation();
  const blockText = useBlockTextMutation();
  const blockUser = useBlockUserMutation();
  const deleteText = useDeleteTextMutation();
  const {
    shineCount,
    isShined,
    isPending: isShinePending,
    handleShinePress,
  } = useTextShine({
    textId: postId,
    initialShineCount: page?.shine,
    initialIsShined: page?.isShine,
  });

  useEffect(() => {
    track(Events.SCREEN_VIEWED, {
      screen_name: "viewer_screen",
      post_id: postId,
    });
  }, [postId]);

  const cover = resolvePureCoverBackground({
    image: page?.image,
    cover: page?.cover,
  });
  const profileImageUrl = isAnonymousPost
    ? undefined
    : normalizeImageUrl(
        viewerData?.profile?.profileImage ||
          (isOwner ? me?.profileImage : undefined),
      );
  const profileName = getProfileName({
    exposure: page?.exposure,
    profileUsername: viewerData?.profile?.username,
    isOwner,
    myUsername: me?.username,
  });
  const generatedAt = getGeneratedAt(page?.generatedDate);
  const targetUser = isAnonymousPost ? undefined : isOwner ? me : authorInfo;
  const authorUsername = isAnonymousPost
    ? "익명"
    : targetUser?.username || profileName || "유저";
  const isFollowing =
    followOverride?.authorId === authorId
      ? followOverride.value
      : Boolean(authorInfo?.isCloseFriend);

  const recentPosts: RecentPost[] = (catalogDetail?.texts ?? [])
    .filter((item) => item.id && item.id !== postId)
    .sort(
      (a, b) =>
        new Date(b.generatedDate).getTime() -
        new Date(a.generatedDate).getTime(),
    )
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      title: item.title || "",
      timeAgo: item.generatedDate ? fromNow(item.generatedDate) : "",
      stars: item.shine ?? 0,
      comments: item.commentCount ?? 0,
      imageUrl: normalizeImageUrl(item.image || item.owner?.profileImage),
    }));
  const recommendationCards = (sameLabelTexts?.data ?? [])
    .filter((item) => item.id !== postId)
    .map(toRecommendationCard)
    .slice(0, 10);

  // A sheet's onClose also fires when it closes because another one opened.
  const closeSheet = (id: ContentBottomSheetId) =>
    setSheet((current) => (current === id ? null : current));

  const handleToggleFollow = () => {
    if (!authorId || isOwner) return;
    const next = !isFollowing;
    (next ? fellow : unfellow).mutate(authorId, {
      onSuccess: () => setFollowOverride({authorId, value: next}),
    });
  };

  const handleBlockUser = async () => {
    if (!authorId || blockUser.isPending) return;
    const confirmed = await dialog.confirm({
      title: "사용자 차단",
      message:
        "이 사용자의 모든 글을 숨기고 운영팀 신고함에 전달합니다. 차단할까요?",
      confirmText: "차단 및 신고",
      cancelText: "취소",
      destructive: true,
    });
    if (!confirmed) return;
    closeSheet("menu");
    try {
      await blockUser.mutateAsync(authorId);
      navigate(-1);
    } catch {
      dialog.alert(
        "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        "차단 실패",
      );
    }
  };

  const handleReportReason = async (reason: string) => {
    try {
      await createReport.mutateAsync({
        targetType: "Text",
        targetId: postId,
        reason,
      });
      await blockText.mutateAsync(postId);
      closeSheet("report");
      showToast("신고가 접수되었습니다");
      navigate(-1);
    } catch (error) {
      dialog.alert(errorMessage(error, "신고 처리에 실패했습니다."), "오류");
    }
  };

  const handleDelete = async () => {
    closeSheet("menu");
    const confirmed = await dialog.confirm({
      title: "이 글을 삭제할까요?",
      confirmText: "삭제",
      cancelText: "취소",
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteText.mutateAsync(postId);
      navigate(-1);
    } catch (error) {
      dialog.alert(errorMessage(error, "글 삭제에 실패했습니다."), "오류");
    }
  };

  const menuActions: ContentMenuAction[] = isOwner
    ? [
        {
          key: "edit",
          label: "수정",
          icon: IconProfileEdit,
          onPress: () => {
            closeSheet("menu");
            navigate(`/write?edit=${encodeURIComponent(postId)}`);
          },
        },
        {
          key: "delete",
          label: "삭제",
          icon: IconProfileTrash,
          destructive: true,
          onPress: handleDelete,
        },
      ]
    : [
        {
          key: "block-user",
          label: "사용자 차단",
          icon: IconWarning,
          onPress: handleBlockUser,
        },
        {
          key: "report",
          label: "신고",
          icon: IconWarning,
          destructive: true,
          onPress: () => setSheet("report"),
        },
      ];

  const renderArticle = () => {
    if (isLoading) return <p className={styles.status}>글을 불러오는 중...</p>;
    if (isError)
      return <p className={styles.status}>글을 불러오지 못했어요.</p>;
    if (!page?.html)
      return <p className={styles.status}>표시할 본문이 없어요.</p>;

    return (
      <div className={styles.article}>
        <ViewerAttachments
          fromTitle={page.from ? fromArticle?.Page?.title : undefined}
          place={place}
          content={content}
        />
        <ArticleHtml html={page.html} />
        {!isOwner && (
          <FeedbackCta
            onPress={() => {
              track(Events.VIEWER_FEEDBACK_CTA_PRESSED, {post_id: postId});
              navigate(`/write?from=${encodeURIComponent(postId)}`);
            }}
          />
        )}
      </div>
    );
  };

  return (
    <main className={styles.viewer}>
      <TextCover
        image={cover.imageUrl}
        color={cover.backgroundColor}
        className={styles.cover}
        loading="eager"
      />

      {/* Keyed by post so a recommended text opens scrolled to its cover. */}
      <div key={postId} className={styles.scroller}>
        <ViewerHeader title={catalogName} onMenu={() => setSheet("menu")} />
        <ViewerHero
          postId={postId}
          exposure={page?.exposure}
          exposureLabel={getExposureLabel(page?.exposure)}
          title={page?.title}
          profileName={profileName}
          profileImageUrl={profileImageUrl}
          date={generatedAt.date}
          time={generatedAt.time}
          readingTimeMinutes={getReadingTimeMinutes(page?.html)}
          onProfile={
            authorId ? () => navigate(`/users/${authorId}`) : undefined
          }
        />

        <section className={styles.panel}>
          {renderArticle()}
          {!isAnonymousPost && (
            <>
              <hr className={styles.divider} />
              <AuthorCard
                authorId={authorId}
                username={targetUser?.username}
                profileImageUrl={profileImageUrl}
                description={targetUser?.description}
                theme={targetUser?.theme}
                followerCount={targetUser?.fellowerCount}
                followingCount={targetUser?.fellowingCount}
                isFollowing={!isOwner && authorId ? isFollowing : undefined}
                isFollowPending={fellow.isPending || unfellow.isPending}
                onToggleFollow={handleToggleFollow}
              />
              {recentPosts.length >= 3 && (
                <RecentPosts
                  title={`${authorUsername}의 ${catalogName}`}
                  posts={recentPosts}
                />
              )}
              {hasLabel && recommendationCards.length > 0 && (
                <Recommendations cards={recommendationCards} />
              )}
            </>
          )}
        </section>
      </div>

      <ActionBar
        isShined={isShined}
        shineCount={shineCount}
        isShinePending={isShinePending}
        onShine={() => {
          track(Events.VIEWER_SHINE_PRESSED, {
            post_id: postId,
            is_shined: isShined,
            shine_count: shineCount,
          });
          handleShinePress();
        }}
        isCommentAllowed={page?.allowComment !== false}
        commentCount={page?.commentCount}
        onComment={() => setSheet("comment")}
        onScrap={() => setSheet("scrap")}
      />

      <MenuBottomsheet
        open={sheet === "menu"}
        onClose={() => closeSheet("menu")}
        actions={menuActions}
      />
      <ScrapBottomsheet
        open={sheet === "scrap"}
        onClose={() => closeSheet("scrap")}
        textId={postId}
        onScrapped={() => showToast("스크랩되었습니다")}
      />
      <CommentBottomsheet
        open={sheet === "comment"}
        onClose={() => closeSheet("comment")}
        textId={postId}
        textOwnerId={page?.owner}
        commentCount={page?.commentCount ?? 0}
      />
      <ReportBottomsheet
        open={sheet === "report"}
        onClose={() => closeSheet("report")}
        isSubmitting={createReport.isPending || blockText.isPending}
        onSelectReason={handleReportReason}
      />
      <Toast message={toastMessage} variant="dark" />
    </main>
  );
}
