import dayjs from "dayjs";
import {useMemo} from "react";
import {Link} from "react-router";

import {useMyGgsQuery} from "@/api/gg";
import {
  IconPostCreative,
  IconPostDaily,
  IconPostDeep,
  IconView,
} from "@/assets/icons";

import {relativeDate} from "./PostMeta";
import {Section} from "./Section";
import styles from "./WritingStorage.module.scss";

const POST_TYPES = {
  daily: {label: "일상적인", Icon: IconPostDaily},
  creative: {label: "창의적인", Icon: IconPostCreative},
  deep: {label: "깊은", Icon: IconPostDeep},
} as const;

type PostType = keyof typeof POST_TYPES;

const THEME_TO_TYPE: Record<number, PostType> = {
  0: "daily",
  1: "creative",
  2: "deep",
};

// 글감 창고: writing prompts generated for the user, newest first.
export const WritingStorage = ({userId}: {userId: string}) => {
  const {data} = useMyGgsQuery(
    {page: 1, limit: 20},
    {userId, enabled: !!userId},
  );

  const cards = useMemo(
    () =>
      (data?.data ?? [])
        .filter((item) => !!item.createdAt)
        .sort(
          (a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf(),
        )
        .map((item, index) => ({
          id: item.id || item._id || `gg-${index}`,
          title: item.title,
          type: THEME_TO_TYPE[item.theme] ?? "daily",
          isBroadcast: item.isBroadcast === true,
          date: item.createdAt ?? "",
        })),
    [data?.data],
  );

  if (cards.length === 0) return null;

  return (
    <Section
      title="글감 창고"
      description="이런 주제는 어때요? 다양한 글감을 읽어보세요"
    >
      <ul className={styles.list}>
        {cards.map((card) => {
          const {label, Icon} = POST_TYPES[card.type];
          return (
            <li key={card.id}>
              <Link
                to={`/write?gg=${encodeURIComponent(card.id)}`}
                className={styles.card}
              >
                <span className={styles.type}>
                  <Icon className={styles.typeIcon} aria-hidden />
                  <span className={`${styles.typeLabel} ${styles[card.type]}`}>
                    {label}
                  </span>
                </span>
                {card.isBroadcast && (
                  <span className={styles.pick}>Pick !</span>
                )}
                <span className={styles.title}>{card.title}</span>
                <span className={styles.meta}>
                  <IconView className={styles.viewIcon} aria-hidden />
                  글감 • {relativeDate(card.date)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
};
