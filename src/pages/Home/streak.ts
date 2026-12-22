import dayjs, {type Dayjs} from "dayjs";

import {
  getFirstWeekStartOfMonth,
  getTotalWeeksOfMonth,
  parseTextData,
} from "@/utils";

type Post = {id: string; generatedDate: string};

export type StreakDay = {date: Dayjs; checked: boolean};

const weekDates = (weekStart: Dayjs) =>
  Array.from({length: 7}, (_, i) => weekStart.add(i, "day"));

const monthDates = (month: Dayjs) => {
  const lastWeekStart = month.endOf("month").startOf("day").startOf("week");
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

// Calendar cells for the dashboard: one week, or every week of the month.
export const makeStreak = (
  format: "week" | "month",
  posts: Post[],
  reference: Dayjs,
): StreakDay[] => {
  const parsed = parseTextData(posts);
  const dates =
    format === "week"
      ? weekDates(reference.startOf("week"))
      : monthDates(reference.startOf("month"));
  return dates.map((date) => ({
    date,
    checked: parsed.some((item) => date.isSame(item.dayjs, "day")),
  }));
};

// Post counts of the last `months` months, as a percentage of the busiest one.
export const getMonthlyHeights = (base: Dayjs, posts: Post[], months = 5) => {
  const buckets = Array.from({length: months}, (_, i) => {
    const month = base.subtract(months - 1 - i, "month");
    return {
      month: month.format("YYYY-MM"),
      count: posts.filter((post) =>
        dayjs(post.generatedDate).isSame(month, "month"),
      ).length,
    };
  });
  const max = Math.max(...buckets.map((bucket) => bucket.count), 0);
  return buckets.map((bucket) => ({
    ...bucket,
    height: max === 0 ? 0 : Math.round((bucket.count / max) * 100),
  }));
};

type Bucket<T> = {postCount: number; posts: T[]};

const emptyBuckets = <T>(length: number): Bucket<T>[] =>
  Array.from({length}, () => ({postCount: 0, posts: []}));

const isWithin = (date: Dayjs, start: Dayjs, end: Dayjs) =>
  !date.isBefore(start, "day") && !date.isAfter(end, "day");

// Posts grouped by week of the reference month, or by month of its year.
export const getPostBuckets = <T extends Post>(
  posts: T[],
  reference: Dayjs,
  format: "week" | "month",
): Bucket<T>[] => {
  if (format === "month") {
    const year = reference.startOf("year");
    const start = getFirstWeekStartOfMonth(year);
    const end = year.month(11).endOf("month").endOf("week");
    const buckets = emptyBuckets<T>(12);
    for (const post of posts) {
      const date = dayjs(post.generatedDate);
      if (!isWithin(date, start, end)) continue;
      buckets[date.month()].postCount++;
      buckets[date.month()].posts.push(post);
    }
    return buckets;
  }

  const month = reference.startOf("month");
  const start = getFirstWeekStartOfMonth(month);
  const end = month.endOf("month").endOf("week");
  const total = getTotalWeeksOfMonth(month);
  const buckets = emptyBuckets<T>(total);
  for (const post of posts) {
    const date = dayjs(post.generatedDate);
    if (!isWithin(date, start, end)) continue;
    const week = date.startOf("week").diff(start, "week");
    if (week < 0 || week >= total) continue;
    buckets[week].postCount++;
    buckets[week].posts.push(post);
  }
  return buckets;
};
