import type {TextSearchItem} from "@/api/article";
import {PostCard} from "@/components";
import {isAnonymousExposure, normalizeImageUrl} from "@/utils";

import styles from "./Recommendations.module.scss";

type RecommendationCard = {
  id: string;
  shine: number;
  imageUrl?: string;
  coverColor?: string;
  authorName: string;
  authorProfileImageUrl?: string;
};

const toNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const getCoverUrl = (cover: TextSearchItem["cover"]) =>
  normalizeImageUrl(typeof cover === "string" ? cover : cover?.url);

export const toRecommendationCard = (
  item: TextSearchItem,
): RecommendationCard => {
  const isAnonymous = isAnonymousExposure(item.exposure);
  return {
    id: item.id,
    shine: toNumber(item.shine),
    imageUrl: normalizeImageUrl(item.image) ?? getCoverUrl(item.cover),
    coverColor:
      typeof item.cover === "object" ? item.cover.backgroundColor : undefined,
    authorName: isAnonymous ? "익명" : item.owner?.username || "작성자",
    authorProfileImageUrl: isAnonymous
      ? undefined
      : normalizeImageUrl(item.owner?.profileImage),
  };
};

// "이런 글은 어때요?": texts with the same label, as a horizontal snap list.
export const Recommendations = ({cards}: {cards: RecommendationCard[]}) => (
  <section className={styles.section}>
    <h2 className={styles.title}>이런 글은 어때요?</h2>
    <ul className={styles.list}>
      {cards.map((card) => (
        <li key={card.id} className={styles.card}>
          <PostCard
            postId={card.id}
            image={card.imageUrl}
            color={card.coverColor}
            author={card.authorName}
            authorImage={card.authorProfileImageUrl}
            count={card.shine}
          />
        </li>
      ))}
    </ul>
  </section>
);
