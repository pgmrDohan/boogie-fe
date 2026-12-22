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
} from "@/assets/icons";

import styles from "./CategoryFilter.module.scss";

export const ALL_CATEGORY = "당신을 위한";

// The label doubles as the article `label` value the feed is filtered by.
const CATEGORIES = [
  {key: ALL_CATEGORY},
  {key: "일상", Icon: IconFilterOrdinaryDay},
  {key: "감성", Icon: IconFilterMood},
  {key: "사랑", Icon: IconFilterLove},
  {key: "관계", Icon: IconFilterRelationship},
  {key: "문화", Icon: IconFilterCulture},
  {key: "예술", Icon: IconFilterArt},
  {key: "여행", Icon: IconFilterTrip},
  {key: "성찰", Icon: IconFilterIntrospection},
  {key: "성장", Icon: IconFilterGrowth},
  {key: "꿈", Icon: IconFilterGoal},
  {key: "취미", Icon: IconFilterHobby},
  {key: "정보", Icon: IconFilterInformation},
] as const;

export type Category = (typeof CATEGORIES)[number]["key"];

type CategoryFilterProps = {
  value: Category;
  onChange: (category: Category) => void;
  className?: string;
};

export const CategoryFilter = ({
  value,
  onChange,
  className,
}: CategoryFilterProps) => (
  <div className={[styles.filter, className].filter(Boolean).join(" ")}>
    <ul className={styles.list} aria-label="카테고리">
      {CATEGORIES.map((category) => (
        <li key={category.key}>
          <button
            type="button"
            className={styles.chip}
            aria-pressed={value === category.key}
            onClick={() => onChange(category.key)}
          >
            {"Icon" in category && (
              <category.Icon className={styles.icon} aria-hidden />
            )}
            {category.key}
          </button>
        </li>
      ))}
    </ul>
  </div>
);
