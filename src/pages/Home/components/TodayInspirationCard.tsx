import dayjs, {type Dayjs} from "dayjs";
import {useEffect, useState} from "react";
import {Link} from "react-router";

import {useTodayInspirationsQuery} from "@/api/yg";
import {IconKeyline} from "@/assets/icons";
import {TextCover} from "@/components";
import {formatTimeDiff} from "@/utils";

import styles from "./TodayInspirationCard.module.scss";

// Ticks every second on its own so the rest of the tab does not re-render.
const Countdown = () => {
  const [now, setNow] = useState(() => dayjs());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(dayjs()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <>{`${formatTimeDiff(now, now.endOf("day"))}  뒤에 사라져요`}</>;
};

type TodayInspirationCardProps = {userId: string; today: Dayjs};

export const TodayInspirationCard = ({
  userId,
  today,
}: TodayInspirationCardProps) => {
  const {data} = useTodayInspirationsQuery({userId, enabled: !!userId});
  const preview = data?.[0];
  const imageUrl = preview?.image || preview?.coverImage;

  return (
    <Link to="/today-inspiration" className={styles.card}>
      <TextCover image={imageUrl} className={styles.image} loading="eager" />
      <div>
        <p className={styles.eyebrow}>나를 위한 의미있는 추천</p>
        <p className={styles.title}>
          {`${today.month() + 1}월 ${today.date()}일\n오늘의 영감이 도착했어요!`}
        </p>
        <p className={styles.deadline}>
          <IconKeyline className={styles.keyline} aria-hidden />
          <span>
            <Countdown />
          </span>
        </p>
      </div>
    </Link>
  );
};
