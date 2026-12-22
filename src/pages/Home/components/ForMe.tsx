import type {InfiniteData} from "@tanstack/react-query";
import {useMemo} from "react";

import {
  type LoggedText,
  type LogListResponse,
  useScrapLogsInfiniteQuery,
  useViewLogsInfiniteQuery,
} from "@/api/log";
import {LogoCharacter} from "@/assets/icons";

import {type HomeCard, toLogCard} from "@/pages/Home/cards";
import {Dashboard} from "./Dashboard";
import {useToday} from "@/hooks";
import styles from "./ForMe.module.scss";
import {LingeringPosts} from "./LingeringPosts";
import {RecentPosts} from "./RecentPosts";
import {TodayInspirationCard} from "./TodayInspirationCard";
import {TopPosts} from "./TopPosts";
import {WritingStorage} from "./WritingStorage";

const toCards = <T extends {text?: LoggedText | null}>(
  data?: InfiniteData<LogListResponse<T>>,
) =>
  (data?.pages ?? [])
    .flatMap((page) => page.data)
    .map((log) => toLogCard(log.text))
    .filter((card): card is HomeCard => !!card);

// "나를 위한" tab. Every section hides itself when it has nothing to show.
export const ForMe = ({userId}: {userId: string}) => {
  const today = useToday();
  const scraps = useScrapLogsInfiniteQuery({
    userId,
    limit: 10,
    enabled: !!userId,
  });
  const views = useViewLogsInfiniteQuery({
    userId,
    limit: 10,
    enabled: !!userId,
  });
  const scrapCards = useMemo(() => toCards(scraps.data), [scraps.data]);
  const viewCards = useMemo(() => toCards(views.data), [views.data]);

  return (
    <div className={styles.forMe}>
      <div className={styles.info}>
        <TodayInspirationCard userId={userId} today={today} />
        <Dashboard userId={userId} today={today} />
      </div>
      <WritingStorage userId={userId} />
      <TopPosts userId={userId} />
      <LingeringPosts userId={userId} />
      <RecentPosts
        title="최근 스크랩한 글"
        cards={scrapCards}
        hasNextPage={scraps.hasNextPage}
        isFetchingNextPage={scraps.isFetchingNextPage}
        fetchNextPage={scraps.fetchNextPage}
      />
      <RecentPosts
        title="최근 읽은 글"
        cards={viewCards}
        hasNextPage={views.hasNextPage}
        isFetchingNextPage={views.isFetchingNextPage}
        fetchNextPage={views.fetchNextPage}
      />
      <footer className={styles.quote}>
        <LogoCharacter className={styles.character} aria-hidden />
        <p className={styles.quoteText}>
          글 한 편을 차분히 읽는 것이{"\n"}하루를 새롭게 열어줄 수 있어요
        </p>
      </footer>
    </div>
  );
};
