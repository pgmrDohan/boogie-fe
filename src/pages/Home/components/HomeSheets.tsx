import dayjs, {type Dayjs} from "dayjs";
import {type CSSProperties, type ReactNode, useState} from "react";
import {Link} from "react-router";

import {useUserInfoQuery} from "@/api/user";
import {
  IconClose,
  IconFire,
  IconHandwriting,
  IconInformationSolid,
  IconLeft,
  IconRight,
} from "@/assets/icons";
import {BottomSheet} from "@/components";
import {getTotalWeeksOfMonth} from "@/utils";

import {useMyPostsBetween} from "@/pages/Home/queries";
import {getPostBuckets} from "@/pages/Home/streak";
import styles from "./HomeSheets.module.scss";

type SheetProps = {userId: string; open: boolean; onClose: () => void};

// Week view pages by month, month view pages by year.
const usePeriod = () => {
  const [today] = useState(() => dayjs());
  const [cursor, setCursor] = useState(0);
  const [monthView, setMonthView] = useState(false);
  const unit = monthView ? "year" : "month";
  const reference = today.add(cursor, unit);

  return {
    reference,
    monthView,
    start: reference.startOf(unit),
    end: reference.endOf(unit),
    label: reference.format(monthView ? "YYYY" : "YYYY.MM"),
    prev: () => setCursor((c) => c - 1),
    next: () => setCursor((c) => c + 1),
    toggle: () => {
      setMonthView((v) => !v);
      setCursor(0);
    },
  };
};

type PeriodControlsProps = Pick<
  ReturnType<typeof usePeriod>,
  "label" | "monthView" | "prev" | "next" | "toggle"
>;

const PeriodControls = ({
  label,
  monthView,
  prev,
  next,
  toggle,
}: PeriodControlsProps) => (
  <div className={styles.controls}>
    <div className={styles.period}>
      <button
        type="button"
        className={styles.arrow}
        aria-label="이전"
        onClick={prev}
      >
        <IconLeft />
      </button>
      <span>{label}</span>
      <button
        type="button"
        className={styles.arrow}
        aria-label="다음"
        onClick={next}
      >
        <IconRight />
      </button>
    </div>
    <button type="button" className={styles.viewToggle} onClick={toggle}>
      {monthView ? "월" : "주"}
    </button>
  </div>
);

type SheetFrameProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

const SheetFrame = ({title, onClose, children}: SheetFrameProps) => (
  <div className={styles.sheet}>
    <div className={styles.header}>
      <h2 className={styles.title}>{title}</h2>
      <button
        type="button"
        className={styles.close}
        aria-label="닫기"
        onClick={onClose}
      >
        <IconClose />
      </button>
    </div>
    {children}
  </div>
);

type SummaryProps = {
  value: string;
  suffix: string;
  hint: string;
  illustration: ReactNode;
};

const Summary = ({value, suffix, hint, illustration}: SummaryProps) => (
  <div className={styles.summary}>
    <div>
      <p className={styles.headline}>
        <strong className={styles.value}>{value}</strong>
        {suffix}
      </p>
      <p className={styles.hint}>
        <IconInformationSolid className={styles.hintIcon} aria-hidden />
        {hint}
      </p>
    </div>
    {illustration}
  </div>
);

const columnLabel = (index: number, monthView: boolean) =>
  `${index + 1}${monthView ? "월" : "주"}`;

// Posts written per week (or month), one tappable block per post.
export const PostStreakSheet = ({userId, open, onClose}: SheetProps) => (
  <BottomSheet open={open} onClose={onClose}>
    <PostStreakContent userId={userId} onClose={onClose} />
  </BottomSheet>
);

const PostStreakContent = ({userId, onClose}: Omit<SheetProps, "open">) => {
  const period = usePeriod();
  const {data} = useMyPostsBetween(userId, period.start, period.end, 100);
  const posts = data?.data ?? [];
  const buckets = getPostBuckets(
    posts,
    period.reference,
    period.monthView ? "month" : "week",
  );
  const maxCount = Math.max(...buckets.map((bucket) => bucket.postCount), 1);

  return (
    <SheetFrame title="작성글" onClose={onClose}>
      <PeriodControls {...period} />
      <Summary
        value={`${posts.length}글`}
        suffix="작성하셨네요!"
        hint="블럭을 누르면 해당 글로 이동해요"
        illustration={
          <IconHandwriting className={styles.handwriting} aria-hidden />
        }
      />
      <ol
        className={
          period.monthView ? `${styles.chart} ${styles.monthly}` : styles.chart
        }
        style={{"--max-count": maxCount} as CSSProperties}
      >
        {buckets.map((bucket, index) => (
          <li key={index} className={styles.column}>
            <div className={styles.blocks}>
              {bucket.posts.map((post, i) => (
                <Link
                  key={post.id}
                  to={`/viewer/${post.id}`}
                  className={styles.block}
                  aria-label={post.title}
                  style={
                    {
                      "--from": `${(i / bucket.posts.length) * 100}%`,
                      "--to": `${((i + 1) / bucket.posts.length) * 100}%`,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
            <span className={styles.columnLabel}>
              {columnLabel(index, period.monthView)}
            </span>
          </li>
        ))}
      </ol>
    </SheetFrame>
  );
};

// Share of the weekly (or monthly) goal reached per week (or month).
export const GoalStreakSheet = ({userId, open, onClose}: SheetProps) => (
  <BottomSheet open={open} onClose={onClose}>
    <GoalStreakContent userId={userId} onClose={onClose} />
  </BottomSheet>
);

const isSamePeriod = (date: string, reference: Dayjs, unit: "month" | "week") =>
  dayjs(date).isSame(reference, unit);

const GoalStreakContent = ({userId, onClose}: Omit<SheetProps, "open">) => {
  const period = usePeriod();
  const {data: userInfo} = useUserInfoQuery({enabled: !!userId});
  const {data} = useMyPostsBetween(userId, period.start, period.end, 100);
  const posts = data?.data ?? [];

  const routineGoal = Math.max(1, userInfo?.routineDays ?? 1);
  const monthGoal = routineGoal * getTotalWeeksOfMonth(period.reference);
  const goal = period.monthView ? monthGoal : routineGoal;
  const periodCount = posts.filter((post) =>
    isSamePeriod(
      post.generatedDate,
      period.reference,
      period.monthView ? "month" : "week",
    ),
  ).length;
  const buckets = getPostBuckets(
    posts,
    period.reference,
    period.monthView ? "month" : "week",
  );

  return (
    <SheetFrame title="목표 달성" onClose={onClose}>
      <PeriodControls {...period} />
      <Summary
        value={`${Math.round((periodCount / goal) * 100)}%`}
        suffix="달성했어요!"
        hint="달성 목표를 변경하고 싶으신가요?"
        illustration={<IconFire className={styles.fire} aria-hidden />}
      />
      <Link to="/settings/weekly" className={styles.goalLink}>
        목표 변경하러 가기
        <IconRight aria-hidden />
      </Link>
      <ol
        className={
          period.monthView ? `${styles.chart} ${styles.monthly}` : styles.chart
        }
      >
        {buckets.map((bucket, index) => (
          <li key={index} className={styles.column}>
            <span
              className={styles.gauge}
              style={
                {
                  "--fill": `${Math.min(100, (bucket.postCount / goal) * 100)}%`,
                } as CSSProperties
              }
              aria-hidden
            />
            <span className={styles.columnLabel}>
              {columnLabel(index, period.monthView)}
            </span>
          </li>
        ))}
      </ol>
    </SheetFrame>
  );
};
