import {
  IconClock,
  IconEye,
  IconGlobal,
  IconHideLine,
  IconLock,
  IconUsers,
} from "@/assets/icons";
import {Avatar} from "@/components";

import styles from "./ViewerHero.module.scss";

const EXPOSURE_ICONS = {
  0: IconHideLine,
  1: IconLock,
  2: IconUsers,
  3: IconGlobal,
} as const;

type ViewerHeroProps = {
  postId: string;
  exposure?: number;
  exposureLabel: string;
  title?: string;
  profileName: string;
  profileImageUrl?: string;
  date: string;
  time: string;
  readingTimeMinutes: number;
  onProfile?: () => void;
};

// Title block drawn over the cover. Fades out as the panel covers it.
export const ViewerHero = ({
  postId,
  exposure,
  exposureLabel,
  title,
  profileName,
  profileImageUrl,
  date,
  time,
  readingTimeMinutes,
  onProfile,
}: ViewerHeroProps) => {
  const ExposureIcon =
    EXPOSURE_ICONS[exposure as keyof typeof EXPOSURE_ICONS] ?? IconGlobal;

  return (
    <section className={styles.hero}>
      <p className={styles.visibility}>
        <ExposureIcon className={styles.icon} aria-hidden />
        {`${exposureLabel} #${postId}`}
      </p>
      <h1 className={styles.title}>{title}</h1>
      <button
        type="button"
        className={styles.profile}
        disabled={!onProfile}
        onClick={onProfile}
      >
        <Avatar src={profileImageUrl} size={40} />
        <span className={styles.profileText}>
          <span className={styles.name}>{profileName}</span>
          <span className={styles.info}>
            <span className={styles.dateTime}>
              <span>{date}</span>
              <span>{time}</span>
            </span>
            <span className={styles.stats}>
              <IconClock className={styles.icon} aria-hidden />
              {`${readingTimeMinutes}m`}
              <IconEye className={styles.icon} aria-hidden />0
            </span>
          </span>
        </span>
      </button>
    </section>
  );
};
