import {Link} from "react-router";

import {useSearchTextsQuery} from "@/api/article";
import {IconMail} from "@/assets/icons";
import {TextCover} from "@/components";

import {type HomeCard, toSearchCard} from "@/pages/Home/cards";
import {withSearchDefaults} from "@/pages/Home/queries";
import {PostMeta} from "./PostMeta";
import {Section} from "./Section";
import styles from "./LingeringPosts.module.scss";

// The original post title ("from") above a reply's text.
const Origin = ({title}: {title: string}) => (
  <p className={styles.origin}>
    <IconMail className={styles.mailIcon} aria-hidden />
    <span>{title}</span>
  </p>
);

const Meta = ({card}: {card: HomeCard}) => (
  <PostMeta
    date={card.generatedDate}
    shine={card.shine}
    comments={card.commentCount}
    commentStyle="text"
  />
);

// 내게 영감받은 여운 글: posts written in reply to the user's posts.
export const LingeringPosts = ({userId}: {userId: string}) => {
  const {data} = useSearchTextsQuery(
    withSearchDefaults({from: userId, sortBy: "popularity", limit: 10}),
    {enabled: !!userId},
  );
  const cards = (data?.data ?? []).map(toSearchCard);
  const [main, ...rest] = cards;

  if (!main) return null;

  return (
    <Section title="내게 영감받은 여운 글">
      <div className={styles.wrapper}>
        <Link to={`/viewer/${main.id}`} className={styles.main}>
          <TextCover
            image={main.imageUrl}
            color={main.coverColor}
            className={styles.mainCover}
          />
          <div className={styles.mainBody}>
            <Origin title={main.title} />
            <p className={`${styles.text} ${styles.twoLines}`}>{main.text}</p>
            <Meta card={main} />
          </div>
        </Link>
        {rest.length > 0 && (
          <ul className={styles.list}>
            {rest.slice(0, 2).map((card) => (
              <li key={card.id} className={styles.item}>
                <Link to={`/viewer/${card.id}`} className={styles.row}>
                  <div className={styles.rowBody}>
                    <Origin title={card.title} />
                    <p className={`${styles.text} ${styles.oneLine}`}>
                      {card.text}
                    </p>
                    <Meta card={card} />
                  </div>
                  <TextCover
                    image={card.imageUrl}
                    color={card.coverColor}
                    className={styles.rowCover}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
};
