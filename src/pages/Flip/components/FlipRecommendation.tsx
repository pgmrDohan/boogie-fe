import {Link} from "react-router";

import {type TextSearchItem, useSearchTextsQuery} from "@/api/article";
import {
  useCatalogByIdQuery,
  useCatalogsContainingTextsQuery,
} from "@/api/catalog";
import {
  IconComment,
  IconMenu,
  IconRight,
  IconViewerFeedback,
} from "@/assets/icons";
import {ImageQuoteMark} from "@/assets/images";
import {ShineCount, TextCover} from "@/components";
import {
  formatCount,
  fromNow,
  isAnonymousExposure,
  normalizeImageUrl,
} from "@/utils";

import styles from "./FlipRecommendation.module.scss";

const UNCLASSIFIED_LABEL = "분류 중";
const MAX_POSTS = 3;

type RecommendationPost = {
  id: string;
  title: string;
  generatedDate: string;
  shine: number;
  commentCount: number;
  image?: string;
  score: number;
};

const toNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const toPost = (item: TextSearchItem): RecommendationPost => {
  const shine = toNumber(item.shine);
  const commentCount = toNumber(item.commentCount);
  return {
    id: item.id || "",
    title: item.title || "",
    generatedDate: item.generatedDate || "",
    shine,
    commentCount,
    image: normalizeImageUrl(item.image),
    score: shine + commentCount,
  };
};

// Public texts other than the one being read.
const pickPosts = (items: TextSearchItem[] | undefined, textId: string) =>
  (items ?? [])
    .filter((item) => item.id && !isAnonymousExposure(item.exposure))
    .map(toPost)
    .filter((post) => post.id !== textId);

type FlipRecommendationProps = {
  textId: string;
  authorId: string;
  authorName?: string;
  label?: string;
  // Look the posts up only once the card is about to be seen.
  enabled: boolean;
  onProfile: () => void;
  onFeedback: () => void;
};

// The last page of a text card: more by the same author (their collection,
// then their latest texts, then texts with the same label) and a nudge to
// answer the text with a "여운" text.
export const FlipRecommendation = ({
  textId,
  authorId,
  authorName,
  label,
  enabled,
  onProfile,
  onFeedback,
}: FlipRecommendationProps) => {
  const {containingMap} = useCatalogsContainingTextsQuery(
    enabled ? [textId] : [],
  );
  const catalog = containingMap[textId]?.[0];
  const catalogId = catalog?._id || catalog?.id || "";
  const {data: catalogDetail} = useCatalogByIdQuery({
    id: catalogId,
    enabled: enabled && Boolean(catalogId),
  });
  const {data: authorTexts} = useSearchTextsQuery(
    {authorId, sortBy: "latest", page: 1, limit: 8},
    {enabled: enabled && Boolean(authorId)},
  );
  const {data: labelTexts} = useSearchTextsQuery(
    {q: "", label, sortBy: "popularity", page: 1, limit: 8},
    {enabled: enabled && Boolean(label && label !== UNCLASSIFIED_LABEL)},
  );

  const catalogPosts = pickPosts(catalogDetail?.texts, textId)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_POSTS);
  const authorPosts = pickPosts(authorTexts?.data, textId).slice(0, MAX_POSTS);
  const source =
    catalogPosts.length > 0
      ? {
          name:
            catalogDetail?.title ||
            catalogDetail?.name ||
            catalog?.title ||
            catalog?.name ||
            "목록",
          posts: catalogPosts,
        }
      : authorPosts.length > 0
        ? {name: "최근 작성한 글", posts: authorPosts}
        : {
            name: label ? `'${label}'와 관련된 다른 글` : "관련된 다른 글",
            posts: pickPosts(labelTexts?.data, textId).slice(0, MAX_POSTS),
          };

  return (
    <section className={styles.page}>
      <div className={styles.header}>
        <p className={styles.titleWrapper}>
          <span className={styles.title}>
            {`${authorName ?? "작성자"}님의 글을\n더 읽어볼까요?`}
          </span>
          <img className={styles.quoteMark} src={ImageQuoteMark} alt="" />
        </p>
        <button
          type="button"
          className={styles.profileButton}
          disabled={!authorId}
          onClick={onProfile}
        >
          보러가기
          <IconRight className={styles.icon} aria-hidden />
        </button>
      </div>

      <div className={styles.listSection}>
        <p className={styles.catalogRow}>
          <IconMenu className={styles.icon} aria-hidden />
          <span className={styles.catalogName}>{source.name}</span>
        </p>
        <ul className={styles.posts}>
          {source.posts.map((post) => (
            <li key={post.id}>
              <Link to={`/viewer/${post.id}`} className={styles.post}>
                <span className={styles.postText}>
                  <span className={styles.postTitle}>{post.title}</span>
                  <span className={styles.postMeta}>
                    {post.generatedDate ? fromNow(post.generatedDate) : "오늘"}
                    <ShineCount count={post.shine} className={styles.shine} />
                    <IconComment className={styles.icon} aria-label="댓글" />
                    {formatCount(post.commentCount)}
                  </span>
                </span>
                <TextCover image={post.image} className={styles.postImage} />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <button type="button" className={styles.feedback} onClick={onFeedback}>
        <IconViewerFeedback
          className={styles.feedbackIllustration}
          aria-hidden
        />
        <span className={styles.feedbackText}>
          <span className={styles.feedbackCaption}>이 글이 도움되었다면</span>
          <span className={styles.feedbackTitle}>
            여운 쓰러가기
            <IconRight className={styles.icon} aria-hidden />
          </span>
        </span>
      </button>
    </section>
  );
};
