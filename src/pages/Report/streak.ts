import type {Dayjs} from "dayjs";

import {
  getFirstWeekStartOfMonth,
  getTotalWeeksOfMonth,
  parseTextData,
  startOfIsoWeek,
} from "@/utils";

export const WEEKLY_GOAL = 5;

type Post = {id: string; generatedDate: string};

export type StreakDay = {date: Dayjs; checked: boolean};

export type WeekBar = {count: number; max: boolean; height: number};

const weekDates = (weekStart: Dayjs) =>
  Array.from({length: 7}, (_, i) => weekStart.add(i, "day"));

// From the first week that belongs to the month (its Thursday is in the month)
// through the week that contains the last day of the month.
const monthDates = (month: Dayjs) => {
  const lastWeekStart = startOfIsoWeek(month.endOf("month"));
  const dates: Dayjs[] = [];
  for (
    let cursor = getFirstWeekStartOfMonth(month);
    !cursor.isAfter(lastWeekStart);
    cursor = cursor.add(1, "week")
  ) {
    dates.push(...weekDates(cursor));
  }
  return dates;
};

export const makeStreak = (
  view: "week" | "month",
  posts: Post[],
  reference: Dayjs,
): StreakDay[] => {
  const parsed = parseTextData(posts);
  const dates =
    view === "week"
      ? weekDates(startOfIsoWeek(reference))
      : monthDates(reference.startOf("month"));
  return dates.map((date) => ({
    date,
    checked: parsed.some((post) => date.isSame(post.dayjs, "day")),
  }));
};

// Days written per week of the month, scaled against the best week.
export const makeWeeklyGraph = (now: Dayjs, posts: Post[]): WeekBar[] => {
  const firstWeekStart = getFirstWeekStartOfMonth(now);
  const counts = Array.from(
    {length: getTotalWeeksOfMonth(now)},
    (_, i) =>
      makeStreak("week", posts, firstWeekStart.add(i, "week")).filter(
        (day) => day.checked,
      ).length,
  );
  const maxCount = Math.max(...counts, 0);
  return counts.map((count) => ({
    count,
    max: count === maxCount && count > 0,
    height: maxCount > 0 ? (count / maxCount) * 100 : 0,
  }));
};
