import {useState} from "react";
import {useNavigate} from "react-router";

import {useUpdateUserMutation, useUserInfoQuery} from "@/api/user";
import {CountGrid, Header, Pager, useDialog} from "@/components";

import styles from "./index.module.scss";

const STEP_COUNT = 2;

// "HH:mm" in local time.
const currentTime = () => new Date().toTimeString().slice(0, 5);

// Weekly goal → writing time. Only the weekly goal is saved, as in the app.
export default function RoutineReset() {
  const navigate = useNavigate();
  const dialog = useDialog();
  const [step, setStep] = useState(0);
  const {data: userInfo} = useUserInfoQuery();
  // The saved goal until the user picks another.
  const [picked, setPicked] = useState<number>();
  const count = picked ?? userInfo?.routineDays ?? 0;
  const setCount = setPicked;
  const [time, setTime] = useState(currentTime);
  const {mutate: updateUser, isPending} = useUpdateUserMutation();

  const handleSave = () => {
    updateUser(
      {routineDays: count},
      {
        onSuccess: () => navigate(-1),
        onError: () =>
          void dialog.alert(
            "로그인 상태를 확인하고 다시 시도해주세요.",
            "저장 실패",
          ),
      },
    );
  };

  return (
    <main className={styles.container}>
      <Header />
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="루틴 재설정"
        aria-valuemin={1}
        aria-valuemax={STEP_COUNT}
        aria-valuenow={step + 1}
      >
        {Array.from({length: STEP_COUNT}, (_, index) => (
          <span
            key={index}
            className={index === step ? styles.activeBar : styles.bar}
          />
        ))}
      </div>

      <Pager
        index={step}
        onIndexChange={setStep}
        swipeable={false}
        className={styles.pager}
      >
        <section className={styles.step}>
          <div className={styles.head}>
            <h2 className={styles.title}>
              {"일주일에 몇 편\n글을 쓰고 싶으신가요?"}
            </h2>
            <p className={styles.description}>
              주간 목표는 홈에서 언제든지 변경할 수 있어요
            </p>
          </div>
          <div className={styles.bottom}>
            <CountGrid value={count} onChange={setCount} />
            <button
              type="button"
              className={styles.submit}
              disabled={count === 0}
              onClick={() => setStep(1)}
            >
              다음
            </button>
          </div>
        </section>

        <section className={styles.step}>
          <div className={styles.head}>
            <h2 className={styles.title}>
              {"몰입해서 글을 쓸 수 있는\n시간은 언제인가요?"}
            </h2>
            <p className={styles.description}>
              선택한 시간에 글쓰기 알림이 갈 예정이에요.
            </p>
          </div>
          <div className={styles.bottom}>
            <input
              type="time"
              className={styles.time}
              aria-label="글쓰기 알림 시간"
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
            <button
              type="button"
              className={styles.submit}
              disabled={isPending}
              onClick={handleSave}
            >
              {isPending ? "저장 중..." : "확인"}
            </button>
          </div>
        </section>
      </Pager>
    </main>
  );
}
