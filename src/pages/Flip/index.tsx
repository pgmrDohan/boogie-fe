import {useEffect, useEffectEvent, useMemo, useRef, useState} from "react";

import {isHttpError} from "@/api/client";
import {getFlipTexts, useFlipTextsQuery} from "@/api/feed";
import {useCreateReportMutation} from "@/api/report";
import {useBlockTextMutation, useBlockUserMutation} from "@/api/user";
import {IconBlock, IconWarning} from "@/assets/icons";
import {
  CommentBottomsheet,
  type ContentBottomSheetId,
  type ContentMenuAction,
  MenuBottomsheet,
  ReportBottomsheet,
  ScrapBottomsheet,
  Toast,
  useDialog,
} from "@/components";
import {useContentVisibility, useToast} from "@/hooks";
import {
  Events,
  normalizeImageUrl,
  preloadImages,
  resolvePureCoverBackground,
  track,
} from "@/utils";

import {AdCard} from "./components/AdCard";
import {FlipCard, type FlipCardSheet} from "./components/FlipCard";
import {
  type FlipFeedItem,
  type FlipItem,
  getItemKey,
  insertAds,
  mergeBatches,
  toFlipItem,
} from "./feed";

import styles from "./index.module.scss";

const AD_SLOT = import.meta.env.VITE_ADSENSE_SLOT_FLIP;
// Without AdSense configured an ad card would be an empty screen.
const ADS_ENABLED = Boolean(import.meta.env.VITE_ADSENSE_CLIENT && AD_SLOT);
// Covers to warm up ahead of the current card.
const PRELOAD_AHEAD = 3;

// Batches fetched after the first one, for the first batch they follow.
type MoreBatches = {
  seedKey: string;
  batches: FlipItem[][];
  hasReachedEnd: boolean;
};

const NO_BATCHES: FlipItem[][] = [];

const errorMessage = (error: unknown, fallback: string) =>
  (isHttpError(error) && error.serverMessage) || fallback;

const preloadFrom = (items: FlipFeedItem[], index: number) =>
  preloadImages(
    items
      .slice(index, index + PRELOAD_AHEAD + 1)
      .flatMap((item) =>
        item.type === "flip"
          ? [
              resolvePureCoverBackground({image: item.image, cover: item.cover})
                .imageUrl,
              normalizeImageUrl(item.owner?.profileImage),
            ]
          : [],
      ),
  );

// Full-screen texts to flip through: one card per screen, snapping vertically.
// Within a card the browser paginates the text (see components/FlipCard).
export default function Flip() {
  const dialog = useDialog();
  const isContentVisible = useContentVisibility();
  const {message: toastMessage, showToast} = useToast();
  const feedRef = useRef<HTMLUListElement>(null);
  const sentinelRef = useRef<HTMLLIElement>(null);
  const activeIndexRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [moreState, setMoreState] = useState<MoreBatches | null>(null);
  const [sheet, setSheet] = useState<ContentBottomSheetId | null>(null);
  const [target, setTarget] = useState<FlipItem | null>(null);
  // Comment counts changed from the comment sheet, by text id.
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>(
    {},
  );

  const {data: firstBatch, isLoading, dataUpdatedAt} = useFlipTextsQuery();
  const createReport = useCreateReportMutation();
  const blockText = useBlockTextMutation();
  const blockUser = useBlockUserMutation();

  // A refetched first batch starts the feed over.
  const seedKey = String(dataUpdatedAt);
  const more =
    moreState?.seedKey === seedKey
      ? moreState
      : {seedKey, batches: NO_BATCHES, hasReachedEnd: false};
  const allFlips = useMemo(
    () =>
      mergeBatches([
        (firstBatch ?? []).map((item) => toFlipItem(item, seedKey)),
        ...more.batches,
      ]),
    [firstBatch, seedKey, more.batches],
  );
  const flips = allFlips.filter((item) =>
    isContentVisible(item.textId, item.ownerId),
  );
  const items = ADS_ENABLED ? insertAds(flips) : flips;
  const canFetchMore = flips.length > 0 && !more.hasReachedEnd;

  const trackCardViewed = (index: number) => {
    const item = items[index];
    if (!item) return;
    track(Events.FLIP_CARD_VIEWED, {
      card_index: index,
      card_type: item.type,
      card_id: item.type === "ad" ? item.adId : item.textId,
    });
    preloadFrom(items, index);
  };

  // The first card is seen as soon as it is there.
  const onFirstCard = useEffectEvent(() => trackCardViewed(0));
  const firstKey = items[0] ? getItemKey(items[0], 0) : null;
  useEffect(() => {
    if (firstKey) onFirstCard();
  }, [firstKey]);

  // Every card is one feed height tall, so the settled scroll position gives
  // the current card.
  const onFeedScrollEnd = useEffectEvent((feed: HTMLUListElement) => {
    const index = Math.round(feed.scrollTop / feed.clientHeight);
    if (index === activeIndexRef.current) return;
    activeIndexRef.current = index;
    setActiveIndex(index);
    trackCardViewed(index);
  });

  // `scrollend` does not bubble, so the cards' horizontal pagers do not land
  // here. The list mounts once loading is over.
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const listener = () => onFeedScrollEnd(feed);
    feed.addEventListener("scrollend", listener);
    return () => feed.removeEventListener("scrollend", listener);
  }, [isLoading]);

  const fetchMore = useEffectEvent(async () => {
    if (isFetchingMore || !canFetchMore) return;
    setIsFetchingMore(true);
    try {
      const batchKey = String(Date.now());
      const next = (await getFlipTexts()).map((item) =>
        toFlipItem(item, batchKey),
      );
      const known = new Set(allFlips.map((item) => item.textId));
      const fresh = next.filter(
        (item, index) =>
          !item.textId ||
          (!known.has(item.textId) &&
            next.findIndex((other) => other.textId === item.textId) === index),
      );
      setMoreState(
        fresh.length > 0
          ? {...more, batches: [...more.batches, fresh]}
          : {...more, hasReachedEnd: true},
      );
    } catch {
      // Try again when the end comes into view the next time.
    } finally {
      setIsFetchingMore(false);
    }
  });

  // Load the next batch when the end of the feed is a screen away.
  useEffect(() => {
    const root = feedRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || !canFetchMore || isFetchingMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void fetchMore();
      },
      {root, rootMargin: "0% 0% 100% 0%"},
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [items.length, canFetchMore, isFetchingMore]);

  const openSheet = (flip: FlipItem, id: FlipCardSheet) => {
    track(Events.FLIP_BOTTOMSHEET_OPENED, {sheet: id});
    setTarget(flip);
    setSheet(id);
  };

  // A sheet's onClose also fires when it closes because another one opened.
  const closeSheet = (id: ContentBottomSheetId) =>
    setSheet((current) => (current === id ? null : current));

  const targetId = target?.textId ?? "";
  const targetOwnerId = target?.ownerId ?? "";

  const alertMissingTextId = () =>
    dialog.alert("글 ID를 찾을 수 없어 요청을 처리할 수 없습니다.", "오류");

  const handleBlockText = async () => {
    if (!targetId) {
      alertMissingTextId();
      return;
    }
    try {
      await blockText.mutateAsync(targetId);
      closeSheet("menu");
      showToast("비슷한 글을 추천하지 않아요");
    } catch (error) {
      dialog.alert(
        errorMessage(error, "관심 없음 처리에 실패했습니다."),
        "오류",
      );
    }
  };

  const handleBlockUser = async () => {
    if (!targetOwnerId || blockUser.isPending) return;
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
      await blockUser.mutateAsync(targetOwnerId);
    } catch {
      dialog.alert(
        "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        "차단 실패",
      );
    }
  };

  const handleReportReason = async (reason: string) => {
    if (!targetId) {
      alertMissingTextId();
      return;
    }
    try {
      await createReport.mutateAsync({targetType: "Text", targetId, reason});
      await blockText.mutateAsync(targetId);
      closeSheet("report");
      showToast("신고가 접수되었습니다");
    } catch (error) {
      dialog.alert(errorMessage(error, "신고 처리에 실패했습니다."), "오류");
    }
  };

  const menuActions: ContentMenuAction[] = [
    {
      key: "block",
      label: "관심 없음",
      icon: IconBlock,
      onPress: handleBlockText,
    },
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

  const getCommentCount = (flip: FlipItem) =>
    commentCounts[flip.textId] ?? flip.commentCount ?? 0;

  return (
    <main className={styles.flip}>
      {isLoading ? (
        <div className={styles.loading} role="status" aria-label="불러오는 중">
          <span className={styles.spinner} />
        </div>
      ) : (
        <ul ref={feedRef} className={styles.feed}>
          {items.map((item, index) => (
            <li key={getItemKey(item, index)} className={styles.slot}>
              {item.type === "ad" ? (
                <AdCard slot={AD_SLOT ?? ""} />
              ) : (
                <FlipCard
                  flip={item}
                  isNear={Math.abs(index - activeIndex) <= 1}
                  commentCount={getCommentCount(item)}
                  onOpenSheet={(id) => openSheet(item, id)}
                />
              )}
            </li>
          ))}
          {canFetchMore && (
            <li ref={sentinelRef} className={styles.footer}>
              {isFetchingMore && (
                <span
                  className={styles.spinner}
                  role="status"
                  aria-label="불러오는 중"
                />
              )}
            </li>
          )}
        </ul>
      )}

      <MenuBottomsheet
        open={sheet === "menu"}
        onClose={() => closeSheet("menu")}
        actions={menuActions}
      />
      <ScrapBottomsheet
        open={sheet === "scrap"}
        onClose={() => closeSheet("scrap")}
        textId={target?.textId}
        onScrapped={() => showToast("스크랩되었습니다")}
      />
      <CommentBottomsheet
        open={sheet === "comment"}
        onClose={() => closeSheet("comment")}
        textId={target?.textId}
        textOwnerId={targetOwnerId}
        commentCount={target ? getCommentCount(target) : 0}
        onCommentCountChange={(count) =>
          setCommentCounts((current) => ({...current, [targetId]: count}))
        }
      />
      <ReportBottomsheet
        open={sheet === "report"}
        onClose={() => closeSheet("report")}
        isSubmitting={createReport.isPending || blockText.isPending}
        onSelectReason={handleReportReason}
      />
      <Toast message={toastMessage} variant="light" />
    </main>
  );
}
