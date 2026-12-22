import {useQueryClient} from "@tanstack/react-query";
import {useState} from "react";

import {getGgById, ggKeys, useGenerateGgMutation} from "@/api/gg";
import {useDialog} from "@/components";

import {
  extractGgId,
  MATERIALS,
  type SelectedMaterial,
} from "@/pages/TodayInspiration/materials";

import styles from "./MaterialSelectStep.module.scss";
import {StepHeading} from "./StepHeading";

export const MaterialSelectStep = ({
  onSelect,
}: {
  onSelect: (material: SelectedMaterial) => void;
}) => {
  const dialog = useDialog();
  const queryClient = useQueryClient();
  const generate = useGenerateGgMutation();
  const [pending, setPending] = useState(false);

  const select = async ({type, mood}: (typeof MATERIALS)[number]) => {
    setPending(true);
    try {
      const generatedId = extractGgId(
        await generate.mutateAsync({selectedMood: mood}),
      );
      if (!generatedId) throw new Error("generated gg id missing");

      const gg = await queryClient.fetchQuery({
        queryKey: ggKeys.detail(generatedId),
        queryFn: () => getGgById(generatedId),
      });
      const ggId = gg.id || gg._id || generatedId;
      // The write page loads the material by this id; seed it so it opens instantly.
      queryClient.setQueryData(ggKeys.detail(ggId), gg);
      onSelect({type, ggId, gg});
    } catch {
      await dialog.alert("글감 생성 중 문제가 발생했어요.", "오류");
    } finally {
      setPending(false);
    }
  };

  return (
    <section className={styles.step}>
      <div className={styles.heading}>
        <StepHeading
          eyebrow="두근두근, 어떤 글감이 나올까요?"
          title="원하는 모양을 선택해주세요"
        />
      </div>
      <ul className={styles.options}>
        {MATERIALS.map((material) => (
          <li key={material.type}>
            <button
              type="button"
              className={styles.option}
              disabled={pending}
              onClick={() => void select(material)}
            >
              <material.Shape className={styles.shape} aria-hidden />
              {material.mood}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
