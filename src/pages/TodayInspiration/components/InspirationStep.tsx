import {Link} from "react-router";

import type {TodayInspirationArticle} from "@/api/yg";
import {IconRight} from "@/assets/icons";
import {Spinner, TextCover} from "@/components";

import styles from "./InspirationStep.module.scss";
import {StepButton, StepButtonRow} from "./StepButton";

const DESC_MAX_LENGTH = 167;

const formatDescription = (text: string) => {
  const normalized = text.replace(/\r?\n/g, " ").trim();
  return normalized.length <= DESC_MAX_LENGTH
    ? normalized
    : `${normalized.slice(0, DESC_MAX_LENGTH)}...`;
};

type InspirationStepProps = {
  inspirations: TodayInspirationArticle[];
  loading: boolean;
  index: number;
  onIndexChange: (index: number) => void;
  onNext: () => void;
};

export const InspirationStep = ({
  inspirations,
  loading,
  index,
  onIndexChange,
  onNext,
}: InspirationStepProps) => {
  const current = inspirations[index];

  const goNext = () => {
    if (index + 1 >= inspirations.length) onNext();
    else onIndexChange(index + 1);
  };

  return (
    <section className={styles.step}>
      <div className={styles.content}>
        {loading ? (
          <Spinner size="lg" tone="brand" />
        ) : current ? (
          <>
            <TextCover
              image={current.image || current.coverImage}
              alt={current.title}
              className={styles.cover}
              loading="eager"
            />
            <article className={styles.card}>
              <p className={styles.eyebrow}>다른 세상 들여다보기</p>
              <h1 className={styles.title}>{current.title}</h1>
              <p className={styles.desc}>
                {formatDescription(current.description)}
              </p>
              <Link className={styles.detail} to={`/viewer/${current.textId}`}>
                자세히 읽기
                <IconRight aria-hidden />
              </Link>
            </article>
          </>
        ) : (
          <p className={styles.empty}>오늘의 추천 콘텐츠가 없어요.</p>
        )}
      </div>
      <StepButtonRow>
        <StepButton
          variant="secondary"
          onClick={() => onIndexChange(Math.max(0, index - 1))}
        >
          이전
        </StepButton>
        <StepButton onClick={goNext}>다음</StepButton>
      </StepButtonRow>
    </section>
  );
};
