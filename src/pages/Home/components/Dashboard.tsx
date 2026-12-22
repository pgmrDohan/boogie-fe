import dayjs, {type Dayjs} from "dayjs";
import {type CSSProperties, useState} from "react";

import {useUserInfoQuery} from "@/api/user";
import {IconCheck, IconFire, IconLeft, IconRight} from "@/assets/icons";
import {getOwnerMonth, getWeekOfMonth, startOfIsoWeek} from "@/utils";

import {useMyPostsBetween} from "@/pages/Home/queries";
import {getMonthlyHeights, makeStreak} from "@/pages/Home/streak";
import {GoalStreakSheet, PostStreakSheet} from "./HomeSheets";
import styles from "./Dashboard.module.scss";

type DashboardProps = {userId: string; today: Dayjs};

// Writing calendar plus the "this month" and "goal" summaries, each of which
// opens a detail sheet.
export const Dashboard = ({userId, today}: DashboardProps) => {
  const [cursor, setCursor] = useState(0);
  const [monthView, setMonthView] = useState(false);
  const [sheet, setSheet] = useState<"post" | "goal" | null>(null);

  const {data: userInfo} = useUserInfoQuery({enabled: !!userId});
  const reference = today.add(cursor, monthView ? "month" : "week");

  // The calendar shows the period being paged to: a week, or the month's
  // weeks (which spill into the neighbouring months).
  const calendarStart = monthView
    ? reference.startOf("month").subtract(1, "week")
    : reference.startOf("week");
  const calendarEnd = monthView
    ? reference.endOf("month").add(1, "week")
    : calendarStart.add(6, "day");
  const {data: calendar} = useMyPostsBetween(
    userId,
    calendarStart,
    calendarEnd,
  );

  // The goal counts this week; the bars cover the last five months.
  const weekStart = startOfIsoWeek(today);
  const {data: weekly} = useMyPostsBetween(
    userId,
    weekStart,
    weekStart.add(6, "day"),
  );
  const {data: recent} = useMyPostsBetween(
    userId,
    today.subtract(4, "month").startOf("month"),
    today.endOf("month"),
  );
  const calendarPosts = calendar?.data ?? [];
  const weeklyPosts = weekly?.data ?? [];
  const recentPosts = recent?.data ?? [];
  const monthCount = recentPosts.filter((post) =>
    dayjs(post.generatedDate).isSame(today, "month"),
  ).length;

  const days = makeStreak(
    monthView ? "month" : "week",
    calendarPosts,
    reference,
  );
  const periodLabel = monthView
    ? reference.format("YYYY.MM")
    : `${getOwnerMonth(reference).format("YYYY.MM")} ${getWeekOfMonth(reference)}주`;

  const routineGoal = Math.max(1, userInfo?.routineDays ?? 1);
  const weeklyRatio = (weeklyPosts.length / routineGoal) * 100;

  return (
    <div className={styles.dashboard}>
      <div className={styles.streak}>
        <div className={styles.streakHeader}>
          <div className={styles.period}>
            <button
              type="button"
              className={styles.arrow}
              aria-label="이전"
              onClick={() => setCursor((c) => c - 1)}
            >
              <IconLeft />
            </button>
            <span>{periodLabel}</span>
            <button
              type="button"
              className={styles.arrow}
              aria-label="다음"
              onClick={() => setCursor((c) => c + 1)}
            >
              <IconRight />
            </button>
          </div>
          <button
            type="button"
            className={styles.viewToggle}
            onClick={() => {
              setMonthView(!monthView);
              setCursor(0);
            }}
          >
            {monthView ? "월" : "주"}
          </button>
        </div>
        <ol className={styles.calendar}>
          {days.map(({date, checked}, i) => {
            const isToday = date.isSame(today, "day");
            return (
              <li
                key={date.valueOf()}
                className={
                  isToday ? `${styles.day} ${styles.today}` : styles.day
                }
              >
                {/* Weekday names only on the first row; later rows keep the space. */}
                <span className={styles.weekday}>
                  {i < 7 && date.locale("ko").format("ddd")}
                </span>
                <time dateTime={date.format("YYYY-MM-DD")}>{date.date()}</time>
                <span
                  className={
                    checked ? `${styles.check} ${styles.checked}` : styles.check
                  }
                >
                  {checked && <IconCheck role="img" aria-label="작성함" />}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className={styles.graphs}>
        <button
          type="button"
          className={styles.graph}
          onClick={() => setSheet("post")}
        >
          <span className={styles.graphLabel}>이 달 작성글</span>
          <span className={styles.graphValue}>{`${monthCount}편 작성`}</span>
          <span className={styles.bars} aria-hidden>
            {getMonthlyHeights(today, recentPosts).map((bar) => (
              <span
                key={bar.month}
                className={styles.bar}
                style={{"--height": `${bar.height}%`} as CSSProperties}
              />
            ))}
          </span>
        </button>
        <span className={styles.divider} aria-hidden />
        <button
          type="button"
          className={styles.graph}
          onClick={() => setSheet("goal")}
        >
          <span className={styles.graphLabel}>목표</span>
          <span className={styles.graphValue}>
            {`${Math.round(weeklyRatio)}% 달성`}
          </span>
          <span className={styles.cheer}>
            조금만 더!
            <IconFire className={styles.fire} aria-hidden />
          </span>
          <span
            className={styles.progress}
            style={
              {"--progress": `${Math.min(100, weeklyRatio)}%`} as CSSProperties
            }
            aria-hidden
          />
        </button>
      </div>
      <PostStreakSheet
        userId={userId}
        open={sheet === "post"}
        onClose={() => setSheet(null)}
      />
      <GoalStreakSheet
        userId={userId}
        open={sheet === "goal"}
        onClose={() => setSheet(null)}
      />
    </div>
  );
};
