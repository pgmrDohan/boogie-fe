import {useTextByIdQuery} from "@/api/article";
import {useUserReportQuery} from "@/api/user";
import {IconCrown, IconSentenceStyledYellow} from "@/assets/icons";
import {Header, Spinner, TextCover} from "@/components";
import {useSession, useToday} from "@/hooks";
import {resolvePureCoverBackground} from "@/utils";

import {ReportBackground} from "./components/ReportBackground";
import {StreakCard} from "./components/StreakCard";
import styles from "./index.module.scss";

const Chips = ({items}: {items: string[]}) => (
  <ul className={styles.chips}>
    {items.map((item) => (
      <li key={item} className={styles.chip}>
        {item}
      </li>
    ))}
  </ul>
);

export default function Report() {
  const {userId} = useSession();
  // Only the date matters (today's mark, this month); rolls over at midnight.
  const now = useToday();

  const {
    data: report,
    isLoading,
    isError,
  } = useUserReportQuery({enabled: !!userId});

  const featuredId = report?.featured_entry?.entry_id;
  const {data: featured} = useTextByIdQuery(featuredId, {
    enabled: !!featuredId,
  });
  const featuredCover = resolvePureCoverBackground({
    image: featured?.Page.image,
    cover: featured?.Page.cover,
  });

  if (isLoading) {
    return (
      <main className={styles.status}>
        <Spinner size="lg" tone="brand" />
      </main>
    );
  }

  if (isError || !report || !userId) {
    return (
      <main className={styles.page}>
        <Header />
        <p className={styles.notReady}>
          아직 부기리포트가 준비되지 않았어요.{"\n"}이번 달 글 5편을 채우면
          만나볼 수 있어요.
        </p>
      </main>
    );
  }

  const month = now.month() + 1;
  const keywords = report.monthly_keywords
    ? [
        report.monthly_keywords.emotion,
        ...(report.monthly_keywords.topics ?? []),
      ].filter(Boolean)
    : [];
  const featuredText = [
    report.featured_entry?.title,
    report.featured_entry?.display_quote,
    report.featured_entry?.analysis,
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <main className={styles.page}>
      <ReportBackground />
      <Header title={`${month}월 부기리포트`} className={styles.header} />

      <section className={styles.hero}>
        <p className={styles.bubble}>
          {report.monthly_thesis ?? "이번 달 글을 정리하고 있어요."}
        </p>
        <IconSentenceStyledYellow className={styles.character} aria-hidden />
        <div className={styles.characterTag}>
          <span className={styles.rank}>No.1</span>
          <span className={styles.characterName}>쾌활한 클로버</span>
        </div>
      </section>

      <div className={styles.cards}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>이 달의 키워드</h2>
          <Chips items={keywords} />
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Boogie가 발견한 인사이트</h2>
          <p className={styles.insight}>{report.monthly_insight}</p>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>명예의 전당</h2>
          <div className={styles.honor}>
            <IconCrown className={styles.crown} aria-hidden />
            <span className={styles.honorTag}>{month}월의 부기 픽!</span>
            <TextCover
              image={featuredCover.imageUrl}
              color={featuredCover.backgroundColor}
              alt={report.featured_entry?.title ?? ""}
              className={styles.honorCover}
            />
          </div>
          <p className={styles.insight}>{featuredText}</p>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>이달의 문장</h2>
          <ul className={styles.sentences}>
            {(report.key_sentences ?? []).map((item) => (
              <li key={item.entry_id} className={styles.sentence}>
                “{item.sentence}”
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>글로 보는 나</h2>
          <Chips items={report.writing_profile?.keywords ?? []} />
          <p className={`${styles.insight} ${styles.profileInsight}`}>
            {report.writing_profile?.insight}
          </p>
        </section>

        <StreakCard userId={userId} now={now} />
      </div>
    </main>
  );
}
