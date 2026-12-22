import type {Dayjs} from "dayjs";
import {type CSSProperties, useState} from "react";

import type {TextSearchParams} from "@/api/article";
import {useSearchTextsQuery} from "@/api/article";
import {IconCheck, IconLeft, IconRight} from "@/assets/icons";
import {
  getOwnerMonth,
  getTotalWeeksOfMonth,
  getWeekOfMonth,
  startOfIsoWeek,
} from "@/utils";

import {makeStreak, makeWeeklyGraph, WEEKLY_GOAL} from "@/pages/Report/streak";

import styles from "./StreakCard.module.scss";

// Former echo search: the echo defaults (latest, page 1) are spelled out.
const searchRange = (
  authorId: string,
  start: Dayjs,
  end: Dayjs,
): TextSearchParams => ({
  q: "",
  authorId,
  startDate: start.format("YYYY-MM-DD"),
  endDate: end.format("YYYY-MM-DD"),
  sortBy: "latest",
  page: 1,
  limit: 100,
});

const weekRange = (authorId: string, day: Dayjs) =>
  searchRange(authorId, startOfIsoWeek(day), startOfIsoWeek(day).add(6, "day"));

const monthRange = (authorId: string, day: Dayjs) =>
  searchRange(authorId, day.startOf("month"), day.endOf("month"));

type StreakCardProps = {userId: string; now: Dayjs};

export const StreakCard = ({userId, now}: StreakCardProps) => {
  const [monthView, setMonthView] = useState(false);
  const [cursor, setCursor] = useState(0);
  const reference = now.add(cursor, monthView ? "month" : "week");

  // This month's posts drive the count, graph and goal.
  const {data: monthly} = useSearchTextsQuery(monthRange(userId, now), {
    enabled: !!userId,
  });
  // The calendar follows the week/month being viewed (same query as above at cursor 0 in month view).
  const {data: viewed} = useSearchTextsQuery(
    monthView ? monthRange(userId, reference) : weekRange(userId, reference),
    {enabled: !!userId},
  );

  const monthlyPosts = monthly?.data ?? [];
  const days = makeStreak(
    monthView ? "month" : "week",
    viewed?.data ?? [],
    reference,
  );
  const bars = makeWeeklyGraph(now, monthlyPosts);
  const goalRatio =
    monthlyPosts.length / (WEEKLY_GOAL * getTotalWeeksOfMonth(now));

  const periodLabel = monthView
    ? reference.format("YYYY.MM")
    : `${getOwnerMonth(reference).format("YYYY.MM")} ${getWeekOfMonth(reference)}주`;
  const unit = monthView ? "달" : "주";

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>꾸준히 쓴 당신</h2>

      <div className={styles.section}>
        <div className={styles.calendarHeader}>
          <div className={styles.period}>
            <button
              type="button"
              className={styles.arrow}
              aria-label={`이전 ${unit}`}
              onClick={() => setCursor((c) => c - 1)}
            >
              <IconLeft />
            </button>
            <span className={styles.periodLabel}>{periodLabel}</span>
            <button
              type="button"
              className={styles.arrow}
              aria-label={`다음 ${unit}`}
              onClick={() => setCursor((c) => c + 1)}
            >
              <IconRight />
            </button>
          </div>
          <button
            type="button"
            className={styles.viewToggle}
            aria-label={monthView ? "주 단위로 보기" : "월 단위로 보기"}
            onClick={() => {
              setMonthView(!monthView);
              setCursor(0);
            }}
          >
            {monthView ? "월" : "주"}
          </button>
        </div>
        <ol className={styles.calendar}>
          {days.map((day, i) => {
            const isToday = day.date.isSame(now, "day");
            return (
              <li
                key={day.date.valueOf()}
                className={
                  isToday ? `${styles.day} ${styles.today}` : styles.day
                }
              >
                {i < 7 && (
                  <span className={styles.dayLabel}>
                    {day.date.locale("ko").format("ddd")}
                  </span>
                )}
                <span className={styles.dayNumber}>{day.date.date()}</span>
                <span
                  className={
                    day.checked
                      ? `${styles.check} ${styles.checked}`
                      : styles.check
                  }
                >
                  {day.checked && (
                    <>
                      <IconCheck className={styles.checkIcon} aria-hidden />
                      <span className="sr-only">작성함</span>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>작성글</p>
        <p className={styles.sectionValue}>{monthlyPosts.length}편 작성</p>
        <ol className={styles.graph}>
          {bars.map((bar, i) => (
            <li key={i} className={styles.graphColumn}>
              <div className={styles.barTrack}>
                <div
                  className={
                    bar.max ? `${styles.bar} ${styles.barMax}` : styles.bar
                  }
                  style={{"--bar-height": `${bar.height}%`} as CSSProperties}
                />
              </div>
              <span className={styles.barLabel}>{i + 1}주</span>
              <span className="sr-only">{bar.count}일 작성</span>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.section}>
        <p className={styles.sectionLabel}>목표</p>
        <p className={styles.sectionValue}>
          {Math.round(goalRatio * 100)}% 달성
        </p>
        <div
          className={styles.goalTrack}
          role="progressbar"
          aria-label="목표 달성률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(100, Math.round(goalRatio * 100))}
        >
          <div
            className={styles.goalFill}
            style={
              {"--goal": `${Math.min(100, goalRatio * 100)}%`} as CSSProperties
            }
          />
        </div>
      </div>
    </section>
  );
};
