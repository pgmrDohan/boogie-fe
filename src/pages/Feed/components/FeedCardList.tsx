import {useTextFeedQuery} from "@/api/article";
import {PostCard, Spinner} from "@/components";
import {useContentVisibility} from "@/hooks";
import {normalizeImageUrl} from "@/utils";

import {ALL_CATEGORY, type Category} from "./CategoryFilter";
import {FeedCardGrid} from "./FeedCard";
import styles from "./FeedCardList.module.scss";

// The Recommend tab's grid: today's feed, filtered by category and moderation.
export const FeedCardList = ({category}: {category: Category}) => {
  const isContentVisible = useContentVisibility();
  const {data, isLoading} = useTextFeedQuery();

  if (isLoading) {
    return (
      <div className={styles.status}>
        <Spinner />
      </div>
    );
  }

  const items = (data ?? [])
    .filter((item) => isContentVisible(item.id, item.owner?.id))
    .filter((item) => category === ALL_CATEGORY || item.label === category);

  if (items.length === 0) {
    return <p className={styles.empty}>글이 없습니다</p>;
  }

  return (
    <FeedCardGrid>
      {items.map((item) => (
        <li key={item.id}>
          <PostCard
            postId={item.id}
            title={item.title}
            image={normalizeImageUrl(item.image)}
            author={item.owner?.username || "익명"}
            authorImage={normalizeImageUrl(item.owner?.profileImage)}
            count={item.shine}
          />
        </li>
      ))}
    </FeedCardGrid>
  );
};
