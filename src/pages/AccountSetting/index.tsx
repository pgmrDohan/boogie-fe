import {useState} from "react";
import {useNavigate, useSearchParams} from "react-router";

import {useUpdateUserMutation} from "@/api/user";
import {Pager} from "@/components";
import {storage} from "@/utils";

import {CategoryStep} from "./components/CategoryStep";
import {NameStep} from "./components/NameStep";
import {TimeStep} from "./components/TimeStep";
import {WeeklyStep} from "./components/WeeklyStep";
import styles from "./index.module.scss";

const STEP_COUNT = 4;

// First-run profile setup: name → weekly goal → writing time → topics.
// Only the name and weekly goal are saved, as in the app.
export default function AccountSetting() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState(() => params.get("nickname") ?? "");
  const [weeklyCount, setWeeklyCount] = useState(0);
  const [time, setTime] = useState("08:00");
  const [categories, setCategories] = useState<string[]>([]);
  const {mutate: updateUser, isPending} = useUpdateUserMutation();

  const handleComplete = () => {
    updateUser(
      {username: nickname, routineDays: weeklyCount},
      {
        onSuccess: () => {
          storage.set("isShowGreeting", "true");
          navigate("/home", {replace: true});
        },
      },
    );
  };

  return (
    <main className={styles.container}>
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="계정 설정"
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
        <NameStep
          nickname={nickname}
          onChange={setNickname}
          onNext={() => setStep(1)}
        />
        <WeeklyStep
          count={weeklyCount}
          onChange={setWeeklyCount}
          onNext={() => setStep(2)}
        />
        <TimeStep time={time} onChange={setTime} onNext={() => setStep(3)} />
        <CategoryStep
          selected={categories}
          onChange={setCategories}
          onComplete={handleComplete}
          isSubmitting={isPending}
        />
      </Pager>
    </main>
  );
}
