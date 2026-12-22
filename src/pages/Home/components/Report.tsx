import type {CSSProperties} from "react";
import {Link} from "react-router";

import {useUserInfoQuery, useUserReportQuery} from "@/api/user";
import {
  IconCompleteBoogieReport,
  IconFireSolidColor,
  IconIncompleteBoogieReport,
  IconRight,
  IconSentenceStyledCyan,
  IconSentenceStyledRed,
  IconSentenceStyledYellow,
} from "@/assets/icons";
import {ImageReportShadow} from "@/assets/images";

import {useMyPostsBetween} from "@/pages/Home/queries";
import {useToday} from "@/hooks";
import styles from "./Report.module.scss";

// The monthly report is only sent once this many posts are written.
const MIN_REPORT_POST_COUNT = 5;

// Static in the RN app as well.
const HISTORY = [
  {Icon: IconSentenceStyledCyan, title: "6월 “러브버그의 출현”"},
  {Icon: IconSentenceStyledRed, title: "5월 “아 화나네”"},
  {Icon: IconSentenceStyledYellow, title: "4월 “배고픈건 당연하니까”"},
  {
    Icon: IconSentenceStyledYellow,
    title: "3월 “아쉽다는 건 그만큼 아낀다는 뜻이니까”",
  },
];

// "리포트" tab: progress toward this month's 부기리포트, or a link to it once
// it has been sent.
export const Report = ({userId}: {userId: string}) => {
  const today = useToday();
  const {data: userInfo} = useUserInfoQuery({enabled: !!userId});
  const {data: monthly} = useMyPostsBetween(
    userId,
    today.startOf("month"),
    today.endOf("month"),
  );
  const {data: report, isSuccess} = useUserReportQuery({enabled: !!userId});

  const postCount = monthly?.data?.length || 0;
  const goal = Math.max(MIN_REPORT_POST_COUNT, userInfo?.routineDays ?? 0);
  const progress = Math.min(100, (postCount / goal) * 100);
  const ready = Boolean(isSuccess && report);

  return (
    <div className={ready ? `${styles.report} ${styles.ready}` : styles.report}>
      <section className={styles.status}>
        <div className={styles.badge}>
          {ready ? (
            <>
              <IconCompleteBoogieReport
                className={styles.badgeIcon}
                aria-hidden
              />
              <img src={ImageReportShadow} alt="" className={styles.shadow} />
            </>
          ) : (
            <IconIncompleteBoogieReport
              className={styles.badgeIcon}
              aria-hidden
            />
          )}
        </div>
        <h2 className={styles.notice}>
          {postCount < goal && "부기 리포트까지"}
          {postCount === goal &&
            !ready &&
            "부기리포트를 위한 글을\n다 작성했어요"}
          {ready && `${today.month() + 1}월 부기리포트가\n발송되었어요!`}
        </h2>
        {postCount < goal && (
          <p className={styles.notice}>
            <span className={styles.remaining}>{goal - postCount}편 </span>
            남았어요
          </p>
        )}
        {!ready && (
          <>
            <p className={styles.description}>
              {postCount < goal
                ? "목표를 달성하면 나만의 부기 리포트가 발송돼요."
                : "당신의 글을 분석하고 있어요. 매달 1일 발송돼요."}
            </p>
            <div className={styles.progress}>
              <span
                className={styles.bar}
                style={{"--progress": `${progress}%`} as CSSProperties}
                aria-hidden
              />
              <p className={styles.count}>
                {postCount}/{goal}
              </p>
            </div>
          </>
        )}
        {ready && (
          <Link to="/report" className={styles.open}>
            바로 보러가기
            <IconRight aria-hidden />
          </Link>
        )}
      </section>
      <div className={styles.lower}>
        <div className={styles.teaser}>
          <p className={styles.bubble}>다음 부기 캐릭터는 누굴까?</p>
          <IconFireSolidColor className={styles.fire} aria-hidden />
        </div>
        <section className={styles.history}>
          <h2 className={styles.historyTitle}>역대 부기리포트</h2>
          <ul className={styles.historyList}>
            {HISTORY.map(({Icon, title}) => (
              <li key={title} className={styles.historyItem}>
                <span className={styles.historyIcon}>
                  <Icon aria-hidden />
                </span>
                {title}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
