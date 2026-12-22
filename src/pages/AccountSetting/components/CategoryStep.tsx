import type {ComponentType, SVGProps} from "react";

import {
  IconFilterArt,
  IconFilterCulture,
  IconFilterGoal,
  IconFilterGrowth,
  IconFilterHobby,
  IconFilterInformation,
  IconFilterIntrospection,
  IconFilterLove,
  IconFilterMood,
  IconFilterOrdinaryDay,
  IconFilterRelationship,
  IconFilterTrip,
  IconInformation,
} from "@/assets/icons";

import styles from "./CategoryStep.module.scss";
import {Step} from "./Step";

const MIN_SELECTED = 3;

const CATEGORIES: [string, ComponentType<SVGProps<SVGSVGElement>>][] = [
  ["일상", IconFilterOrdinaryDay],
  ["감성", IconFilterMood],
  ["사랑", IconFilterLove],
  ["관계", IconFilterRelationship],
  ["문화", IconFilterCulture],
  ["예술", IconFilterArt],
  ["여행", IconFilterTrip],
  ["성찰", IconFilterIntrospection],
  ["성장", IconFilterGrowth],
  ["꿈", IconFilterGoal],
  ["취미", IconFilterHobby],
  ["정보", IconFilterInformation],
];

type CategoryStepProps = {
  selected: string[];
  onChange: (selected: string[]) => void;
  onComplete: () => void;
  isSubmitting: boolean;
};

export const CategoryStep = ({
  selected,
  onChange,
  onComplete,
  isSubmitting,
}: CategoryStepProps) => {
  const toggle = (category: string) =>
    onChange(
      selected.includes(category)
        ? selected.filter((c) => c !== category)
        : [...selected, category],
    );

  return (
    <Step
      title={"마지막이에요!\n어떤 주제에 관심있으신가요?"}
      description="관심있는 주제의 글을 추천해 드려요."
      submitLabel="완료"
      disabled={selected.length < MIN_SELECTED || isSubmitting}
      onSubmit={onComplete}
    >
      <div className={styles.body}>
        <ul className={styles.list} aria-label="관심 주제">
          {CATEGORIES.map(([category, Icon]) => (
            <li key={category}>
              <label className={styles.chip}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={selected.includes(category)}
                  onChange={() => toggle(category)}
                />
                <Icon className={styles.chipIcon} aria-hidden />
                {category}
              </label>
            </li>
          ))}
        </ul>
        <p className={styles.hint}>
          <IconInformation className={styles.hintIcon} aria-hidden />
          {MIN_SELECTED}개 이상 선택해주세요
        </p>
      </div>
    </Step>
  );
};
