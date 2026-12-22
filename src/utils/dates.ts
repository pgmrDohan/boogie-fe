import dayjs, {type Dayjs} from "dayjs";
import "dayjs/locale/ko";
import duration from "dayjs/plugin/duration";

dayjs.extend(duration);
// 한 주의 시작은 월요일
dayjs.Ls.en.weekStart = 1;

export const startOfIsoWeek = (d: Dayjs) => {
  const diffToMon = (d.day() + 6) % 7;
  return d.startOf("day").subtract(diffToMon, "day");
};

export const getOwnerMonth = (d: Dayjs) => startOfIsoWeek(d).add(3, "day");

// 해당 월의 첫째 주 월요일을 반환
export const getFirstWeekStartOfMonth = (referenceMonth: Dayjs): Dayjs => {
  const monthStart = referenceMonth.startOf("month").startOf("day");
  const weekStartOfDay1 = startOfIsoWeek(monthStart);
  const thursdayOfThatWeek = weekStartOfDay1.add(3, "day");
  return thursdayOfThatWeek.month() === monthStart.month()
    ? weekStartOfDay1
    : weekStartOfDay1.add(1, "week");
};

export const formatTimeDiff = (now: Dayjs, deadtime: Dayjs) => {
  const dur = dayjs.duration(Math.max(0, deadtime.diff(now)));
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(Math.floor(dur.asHours()))} : ${pad(dur.minutes())} : ${pad(dur.seconds())}`;
};

export const parseTextData = <T extends {generatedDate: string; id: string}>(
  textData: T[],
) => textData.map((item) => ({...item, dayjs: dayjs(item.generatedDate)}));

const getLastWeekStartOfMonth = (referenceMonth: Dayjs): Dayjs => {
  const monthRef = referenceMonth.startOf("month");
  let lastWeekStart = startOfIsoWeek(monthRef.endOf("month"));
  if (lastWeekStart.add(3, "day").month() !== monthRef.month()) {
    lastWeekStart = lastWeekStart.subtract(1, "week");
  }
  return lastWeekStart;
};

export const getTotalWeeksOfMonth = (referenceMonth: Dayjs): number => {
  const monthRef = referenceMonth.startOf("month");
  return (
    getLastWeekStartOfMonth(monthRef).diff(
      getFirstWeekStartOfMonth(monthRef),
      "week",
    ) + 1
  );
};

export const fromNow = (date: string | Dayjs): string => {
  const d = typeof date === "string" ? dayjs(date) : date;
  const diffDays = dayjs().diff(d, "day");
  if (diffDays <= 0) return "오늘";
  if (diffDays <= 30) return `${diffDays}일 전`;
  return d.format("YYYY.MM.DD");
};

// "2024. 01. 05." (the RN toLocaleDateString("ko-KR") output)
export const formatDate = (date: string | Dayjs) =>
  dayjs(date).format("YYYY. MM. DD.");

// Day-level age: "오늘", "N일 전", "N개월 전", "N년 전". Future dates count as today.
export const daysAgo = (date: string | Dayjs) => {
  const diffDays = dayjs().diff(date, "day");
  if (diffDays <= 0) return "오늘";
  if (diffDays < 30) return `${diffDays}일 전`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}개월 전`;
  return `${Math.floor(diffMonths / 12)}년 전`;
};

// "방금 전", "5분 전", "3시간 전", "2일 전"
export const timeAgo = (date: string) => {
  const diffMins = Math.floor(dayjs().diff(dayjs(date), "minute"));
  if (diffMins < 1) return "방금 전";
  if (diffMins < 60) return `${diffMins}분 전`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}시간 전`;
  return `${Math.floor(diffHours / 24)}일 전`;
};

// 오늘이 이번 달에 몇 주차인지 구하기
export const getWeekOfMonth = (now: Dayjs): number => {
  const weekStart = startOfIsoWeek(now);
  const ownerMonth = weekStart.add(3, "day").startOf("month");
  const firstWeekStart = getFirstWeekStartOfMonth(ownerMonth);
  const totalWeeks = getTotalWeeksOfMonth(ownerMonth);
  const weekIndex = weekStart.diff(firstWeekStart, "week") + 1;
  return Math.min(Math.max(weekIndex, 1), totalWeeks);
};
