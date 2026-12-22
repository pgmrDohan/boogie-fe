import {
  type MouseEvent,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import {useNavigate} from "react-router";

import {useTextByIdQuery} from "@/api/article";
import {
  useFellowUserMutation,
  useFollowingQuery,
  useUnfellowUserMutation,
  useUserInfoQuery,
} from "@/api/user";
import {
  IconBookmark,
  IconClock,
  IconComment,
  IconEye,
  IconGlobal,
  IconHideLine,
  IconLock,
  IconMenu,
  IconShine,
  IconUsers,
} from "@/assets/icons";
import {ArticleHtml, Avatar, TextCover} from "@/components";
import {useTextShine} from "@/hooks";
import {
  Events,
  formatCount,
  getExposureLabel,
  getGeneratedAt,
  getReadingTimeMinutes,
  isAnonymousExposure,
  resolvePureCoverBackground,
  track,
} from "@/utils";

import {useAttachedContentQuery, useAttachedPlaceQuery} from "@/api/external";
import type {FlipItem} from "@/pages/Flip/feed";
import {FlipAttachments} from "./FlipAttachments";
import {FlipRecommendation} from "./FlipRecommendation";

import styles from "./FlipCard.module.scss";

const EXPOSURE_ICONS = {
  0: IconHideLine,
  1: IconLock,
  2: IconUsers,
  3: IconGlobal,
} as const;

export type FlipCardSheet = "scrap" | "menu" | "comment";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type FlipCardProps = {
  flip: FlipItem;
  // The card is on screen or next to it: look up what it links to.
  isNear: boolean;
  commentCount: number;
  onOpenSheet: (sheet: FlipCardSheet) => void;
};

// One text in the Flip feed: the cover blurred behind, the text paginated by
// the browser (CSS multi-column, one column per page, scrolled horizontally
// with scroll-snap) and the author/shine/comment row below.
export const FlipCard = ({
  flip,
  isNear,
  commentCount,
  onOpenSheet,
}: FlipCardProps) => {
  const navigate = useNavigate();
  const pagesRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef(0);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [followOverride, setFollowOverride] = useState<boolean | null>(null);

  const {textId, ownerId: authorId} = flip;
  const isAnonymous = isAnonymousExposure(flip.exposure);
  const authorName = isAnonymous ? "익명" : flip.owner?.username;

  const {data: me} = useUserInfoQuery();
  const {data: following = []} = useFollowingQuery();
  const isMine = Boolean(me?.id) && me?.id === authorId;
  const isFollowing =
    followOverride ?? following.some((user) => user.id === authorId);
  const fellow = useFellowUserMutation();
  const unfellow = useUnfellowUserMutation();
  const isFollowPending = fellow.isPending || unfellow.isPending;

  const {
    shineCount,
    isShined,
    isPending: isShinePending,
    handleShinePress,
  } = useTextShine({
    textId,
    initialShineCount: flip.shine,
    initialIsShined: flip.isShine,
  });

  const {data: fromArticle} = useTextByIdQuery(flip.from ?? undefined, {
    enabled: isNear,
  });
  const {data: place} = useAttachedPlaceQuery(flip.googlePlaceId, {
    enabled: isNear,
  });
  const {data: content} = useAttachedContentQuery(
    {isbn: flip.isbn, tmdbId: flip.tmdbId},
    {enabled: isNear},
  );

  const html = flip.html ?? `<p>${escapeHtml(flip.text ?? "")}</p>`;
  const cover = resolvePureCoverBackground({
    image: flip.image,
    cover: flip.cover,
  });
  const generatedAt = getGeneratedAt(flip.generatedDate);
  const ExposureIcon =
    EXPOSURE_ICONS[flip.exposure as keyof typeof EXPOSURE_ICONS] ?? IconGlobal;
  const label = flip.label?.trim();

  const handleProfile = () => {
    if (isAnonymous || !authorId) return;
    navigate(`/users/${authorId}`);
  };

  const handleToggleFollow = () => {
    track(Events.FLIP_FELLOW_PRESSED, {
      action: isFollowing ? "unfollow" : "follow",
      profile_name: flip.owner?.username ?? "",
    });
    if (!authorId || isMine || isFollowPending) return;
    const next = !isFollowing;
    setFollowOverride(next);
    (next ? fellow : unfellow).mutate(authorId, {
      onError: () => setFollowOverride(!next),
    });
  };

  const handleFeedback = () => {
    track(Events.VIEWER_FEEDBACK_CTA_PRESSED, {post_id: textId});
    if (isMine || !textId) return;
    navigate(`/write?from=${encodeURIComponent(textId)}`);
  };

  // A tap on the left half goes back a page, on the right half forward,
  // wrapping around at both ends (links and buttons keep their own action).
  // The page width is the pager's own width, read at the time of the tap.
  const handlePagesClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a, button"))
      return;
    const pages = event.currentTarget;
    const isForward = event.clientX >= document.documentElement.clientWidth / 2;
    const isAtStart = pages.scrollLeft <= 0;
    const isAtEnd =
      pages.scrollLeft + pages.clientWidth >= pages.scrollWidth - 1;
    const left = isForward
      ? isAtEnd
        ? 0
        : pages.scrollLeft + pages.clientWidth
      : isAtStart
        ? pages.scrollWidth
        : pages.scrollLeft - pages.clientWidth;
    pages.scrollTo({left, behavior: "smooth"});
  };

  // Each page is exactly one pager width wide, so the settled scroll position
  // gives the page number.
  const onPagesScrollEnd = useEffectEvent((pages: HTMLDivElement) => {
    const to = Math.round(pages.scrollLeft / pages.clientWidth);
    const from = pageRef.current;
    if (to === from) return;
    pageRef.current = to;
    setPage(to);
    track(Events.FLIP_PAGE_CHANGED, {
      from,
      to,
      direction: to > from ? "next" : "prev",
    });
  });

  useEffect(() => {
    const pages = pagesRef.current;
    if (!pages) return;
    const listener = () => onPagesScrollEnd(pages);
    pages.addEventListener("scrollend", listener);
    return () => pages.removeEventListener("scrollend", listener);
  }, []);

  // The browser lays the article out in pager-wide columns, so the page count
  // is the scroll width in pager widths. Nothing is cut or measured per line;
  // this only counts the columns, again whenever the pager resizes, the fonts
  // finish loading or an image inside it loads.
  useEffect(() => {
    const pages = pagesRef.current;
    if (!pages) return;
    let active = true;
    const count = () => {
      if (!active || pages.clientWidth === 0) return;
      setPageCount(
        Math.max(1, Math.round(pages.scrollWidth / pages.clientWidth)),
      );
    };
    const observer = new ResizeObserver(count);
    observer.observe(pages);
    pages.addEventListener("load", count, true);
    void document.fonts.ready.then(count);
    count();
    return () => {
      active = false;
      observer.disconnect();
      pages.removeEventListener("load", count, true);
    };
  }, []);

  const goToPage = (index: number) => {
    const pages = pagesRef.current;
    pages?.scrollTo({left: index * pages.clientWidth, behavior: "smooth"});
  };

  return (
    <article className={styles.card}>
      <TextCover
        image={cover.imageUrl}
        color={cover.backgroundColor}
        className={styles.backdrop}
      />

      <div className={styles.pageBar}>
        {Array.from({length: pageCount}, (_, index) => (
          <button
            key={index}
            type="button"
            className={styles.pageSegment}
            aria-label={`${index + 1} / ${pageCount} 페이지`}
            aria-current={index === Math.min(page, pageCount - 1) || undefined}
            onClick={() => goToPage(index)}
          />
        ))}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="스크랩"
          onClick={() => onOpenSheet("scrap")}
        >
          <IconBookmark className={styles.actionIcon} />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="더보기"
          onClick={() => onOpenSheet("menu")}
        >
          <IconMenu className={styles.actionIcon} />
        </button>
      </div>

      <div ref={pagesRef} className={styles.pages} onClick={handlePagesClick}>
        <header className={styles.heading}>
          <h2 className={styles.title}>{flip.title ?? ""}</h2>
          <div className={styles.meta}>
            <p className={styles.metaGroup}>
              <span>{generatedAt.date}</span>
              <span>{generatedAt.time}</span>
              <span className={styles.metaDivider} aria-hidden />
              <IconClock className={styles.metaIcon} aria-label="읽는 시간" />
              <span>{`${getReadingTimeMinutes(html)}m`}</span>
              <IconEye className={styles.metaIcon} aria-label="조회수" />
              <span>{formatCount(flip.viewCount ?? 0)}</span>
            </p>
            <p className={styles.metaGroup}>
              <ExposureIcon className={styles.metaIcon} aria-hidden />
              {getExposureLabel(flip.exposure)}
            </p>
          </div>
        </header>
        <FlipAttachments
          fromTitle={flip.from ? fromArticle?.Page?.title : undefined}
          place={place}
          content={content}
        />
        <ArticleHtml html={html} tone="dark" className={styles.article} />
        {!isAnonymous && (
          <FlipRecommendation
            textId={textId}
            authorId={authorId}
            authorName={authorName}
            label={label}
            enabled={isNear}
            onProfile={handleProfile}
            onFeedback={handleFeedback}
          />
        )}
      </div>

      <footer className={styles.footer}>
        <div className={styles.author}>
          <button
            type="button"
            className={styles.profile}
            disabled={isAnonymous || !authorId}
            onClick={handleProfile}
          >
            <Avatar
              src={isAnonymous ? undefined : flip.owner?.profileImage}
              className={styles.avatar}
            />
            <span className={styles.profileName}>{authorName ?? ""}</span>
          </button>
          {!isAnonymous && !isMine && (
            <button
              type="button"
              className={isFollowing ? styles.following : styles.follow}
              disabled={isFollowPending}
              onClick={handleToggleFollow}
            >
              {isFollowing ? "펠로잉" : "펠로우"}
            </button>
          )}
        </div>
        <div className={styles.metrics}>
          <button
            type="button"
            className={
              isShined ? `${styles.metric} ${styles.shined}` : styles.metric
            }
            aria-pressed={isShined}
            disabled={isShinePending}
            onClick={handleShinePress}
          >
            <IconShine className={styles.metricIcon} aria-hidden />
            <span className="sr-only">빛내기</span>
            {formatCount(shineCount)}
          </button>
          {flip.allowComment !== false ? (
            <button
              type="button"
              className={styles.metric}
              onClick={() => onOpenSheet("comment")}
            >
              <IconComment className={styles.metricIcon} aria-hidden />
              <span className="sr-only">댓글</span>
              {formatCount(commentCount)}
            </button>
          ) : (
            <p className={`${styles.metric} ${styles.disabled}`}>
              <IconComment className={styles.metricIcon} aria-hidden />
              댓글 비허용
            </p>
          )}
        </div>
      </footer>
    </article>
  );
};
