import {useState} from "react";
import {useNavigate} from "react-router";

import {
  ImageOnboarding01,
  ImageOnboarding02,
  ImageOnboarding03,
  ImageOnboarding04,
  ImageOnboarding05,
  ImageOnboarding06,
} from "@/assets/images";
import {Pager} from "@/components";
import {Events, flags, track} from "@/utils";

import styles from "./index.module.scss";

// Each title is a list of [text, highlighted] segments.
type Slide = {title: [string, boolean][]; description: string; image: string};

const SLIDES: Slide[] = [
  {
    title: [
      ["진솔한 ", true],
      ["나의 이야기를 써요", false],
    ],
    description: "네 가지 공개범위로 마음 속 이야기를\n자유롭게 작성해요.",
    image: ImageOnboarding01,
  },
  {
    title: [
      ["매일 ", true],
      ["쓰고 읽고싶어질 거예요", false],
    ],
    description:
      "24시간 동안만 열람할 수 있는 오늘의 영감.\n나만을 위한 글감과 큐레이션을 만나보세요.",
    image: ImageOnboarding02,
  },
  {
    title: [
      ["나에게 ", true],
      ["한 발자국 더 다가가요", false],
    ],
    description:
      "한 달 동안 쓴 글을 기반으로\n나를 분석하는 부기 리포트를 받아요.",
    image: ImageOnboarding03,
  },
  {
    title: [
      ["주변", true],
      ["의 이야기를 만나요", false],
    ],
    description:
      "내 관심사를 바탕으로 피드를 볼 수 있어요.\n진솔한 글들로 이루어져있어요.",
    image: ImageOnboarding04,
  },
  {
    title: [
      ["더 ", false],
      ["편해진 ", true],
      ["글읽기를 경험해요", false],
    ],
    description:
      "플립에서는 좌우로 읽고 있던 글을,\n위아래로 새로운 글들을 읽을 수 있어요.",
    image: ImageOnboarding05,
  },
  {
    title: [
      ["진솔한 ", true],
      ["나의 이야기를 써요", false],
    ],
    description:
      "마음을 울리는 글을 발견하셨나요?\n여운 남기기로 글에 대한 감상을 적어보세요",
    image: ImageOnboarding06,
  },
];

const LAST = SLIDES.length - 1;

export default function Onboarding() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);

  const finish = () => {
    flags.setOnboarded();
    navigate("/sign-in", {replace: true});
  };

  const handleSkip = () => {
    track(Events.ONBOARDING_SKIP_PRESSED, {slide_index: index});
    finish();
  };

  const handleNext = () => {
    if (index < LAST) {
      track(Events.ONBOARDING_NEXT_PRESSED, {slide_index: index});
      setIndex(index + 1);
    } else {
      track(Events.ONBOARDING_COMPLETED);
      finish();
    }
  };

  return (
    <main className={styles.container}>
      <div className={styles.header}>
        <button type="button" className={styles.skip} onClick={handleSkip}>
          건너뛰기
        </button>
      </div>

      <Pager index={index} onIndexChange={setIndex} className={styles.pager}>
        {SLIDES.map((slide, slideIndex) => (
          <div key={slideIndex} className={styles.slide}>
            <div className={styles.text}>
              <h2 className={styles.title}>
                {slide.title.map(([text, highlighted]) =>
                  highlighted ? (
                    <em key={text} className={styles.highlight}>
                      {text}
                    </em>
                  ) : (
                    text
                  ),
                )}
              </h2>
              <p className={styles.description}>{slide.description}</p>
            </div>
            {/* Each slide carries its own dots, so they need no positioning. */}
            <div
              className={styles.dots}
              role="img"
              aria-label={`${slideIndex + 1} / ${SLIDES.length}`}
            >
              {SLIDES.map((_, dotIndex) => (
                <span
                  key={dotIndex}
                  className={
                    dotIndex === slideIndex ? styles.activeDot : styles.dot
                  }
                />
              ))}
            </div>
            <img
              className={styles.image}
              src={slide.image}
              alt=""
              decoding="async"
            />
          </div>
        ))}
      </Pager>

      <div className={styles.footer}>
        <button type="button" className={styles.next} onClick={handleNext}>
          {index === LAST ? "부기 시작하기" : "다음"}
        </button>
      </div>
    </main>
  );
}
