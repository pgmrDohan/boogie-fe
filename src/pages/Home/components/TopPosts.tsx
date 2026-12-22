import dayjs from "dayjs";
import {useMemo} from "react";
import {Link} from "react-router";

import {useSearchTextsQuery} from "@/api/article";
import {TextCover} from "@/components";

import {toSearchCard} from "@/pages/Home/cards";
import {withSearchDefaults} from "@/pages/Home/queries";
import {PostMeta} from "./PostMeta";
import {Section} from "./Section";
import styles from "./TopPosts.module.scss";

// 나의 인기글 Top3: the user's posts ranked by shine + comments, newest first
// on ties (or when nothing has engagement yet). Hidden under 3 posts.
export const TopPosts = ({userId}: {userId: string}) => {
  const {data} = useSearchTextsQuery(
    withSearchDefaults({authorId: userId, sortBy: "latest", limit: 100}),
    {enabled: !!userId},
  );
  const total = data?.pagination?.total ?? data?.data?.length ?? 0;

  const ranked = useMemo(() => {
    if (total < 3) return [];
    const cards = (data?.data ?? []).map(toSearchCard);
    const hasEngagement = cards.some((card) => card.score > 0);
    return cards
      .sort((a, b) =>
        hasEngagement && b.score !== a.score
          ? b.score - a.score
          : dayjs(b.generatedDate).valueOf() - dayjs(a.generatedDate).valueOf(),
      )
      .slice(0, 3);
  }, [data?.data, total]);

  if (ranked.length < 3) return null;

  return (
    <Section title="나의 인기글" strong="Top3">
      <ol className={styles.list}>
        {ranked.map((card, index) => (
          <li key={card.id} className={styles.item}>
            <Link to={`/viewer/${card.id}`} className={styles.link}>
              <span className={styles.rank}>{index + 1}</span>
              <span className={styles.body}>
                <span className={styles.title}>{card.title}</span>
                <PostMeta
                  date={card.generatedDate}
                  shine={card.shine}
                  comments={card.commentCount}
                  commentStyle="icon"
                />
              </span>
              <TextCover
                image={card.imageUrl}
                color={card.coverColor}
                className={styles.cover}
              />
            </Link>
          </li>
        ))}
      </ol>
    </Section>
  );
};
