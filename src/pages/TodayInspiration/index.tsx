import {useState} from "react";

import {useTodayInspirationsQuery} from "@/api/yg";
import {Header} from "@/components";
import {useSession} from "@/hooks";

import {InspirationStep} from "./components/InspirationStep";
import {IntroStep} from "./components/IntroStep";
import {MaterialIntroStep} from "./components/MaterialIntroStep";
import {MaterialSelectStep} from "./components/MaterialSelectStep";
import {MaterialStep} from "./components/MaterialStep";
import styles from "./index.module.scss";
import type {SelectedMaterial} from "./materials";

type Stage =
  "intro" | "inspiration" | "materialIntro" | "materialSelect" | "material";

export default function TodayInspiration() {
  const {userId} = useSession();
  const [stage, setStage] = useState<Stage>("intro");
  const [inspirationIndex, setInspirationIndex] = useState(0);
  const [material, setMaterial] = useState<SelectedMaterial | null>(null);

  const {data, isLoading} = useTodayInspirationsQuery({
    userId: userId ?? undefined,
    enabled: !!userId,
  });
  const inspirations = data ?? [];
  const index = Math.min(
    inspirationIndex,
    Math.max(0, inspirations.length - 1),
  );

  // The top of the page is tinted by whatever is on screen.
  const tint =
    stage === "inspiration" && inspirations.length > 0
      ? `inspiration-${index % 3}`
      : stage === "material" && material
        ? material.type
        : undefined;

  return (
    <main className={styles.page} data-tint={tint}>
      <Header transparent className={styles.header} />
      {stage === "intro" && (
        <IntroStep onNext={() => setStage("inspiration")} />
      )}
      {stage === "inspiration" && (
        <InspirationStep
          inspirations={inspirations}
          loading={isLoading}
          index={index}
          onIndexChange={setInspirationIndex}
          onNext={() => setStage("materialIntro")}
        />
      )}
      {stage === "materialIntro" && (
        <MaterialIntroStep onNext={() => setStage("materialSelect")} />
      )}
      {stage === "materialSelect" && (
        <MaterialSelectStep
          onSelect={(selected) => {
            setMaterial(selected);
            setStage("material");
          }}
        />
      )}
      {stage === "material" && material && <MaterialStep material={material} />}
    </main>
  );
}
