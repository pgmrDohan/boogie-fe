import {useNavigate} from "react-router";

import {
  MATERIALS,
  type SelectedMaterial,
} from "@/pages/TodayInspiration/materials";

import styles from "./MaterialStep.module.scss";
import {StepButton, StepButtonRow} from "./StepButton";

export const MaterialStep = ({material}: {material: SelectedMaterial}) => {
  const navigate = useNavigate();
  const {Badge, mood} =
    MATERIALS.find((item) => item.type === material.type) ?? MATERIALS[0];

  return (
    <section className={styles.step}>
      <div className={styles.content}>
        <Badge className={styles.badge} aria-hidden />
        <span className={`${styles.type} ${styles[material.type]}`}>
          {mood}
        </span>
        <article className={styles.card}>
          <p className={styles.eyebrow}>✍️ 오늘의 글감</p>
          <h1 className={styles.title}>{material.gg.title}</h1>
          <p className={styles.desc}>{material.gg.description}</p>
        </article>
      </div>
      <StepButtonRow>
        <StepButton variant="secondary" onClick={() => navigate(-1)}>
          완료
        </StepButton>
        <StepButton
          onClick={() =>
            navigate(`/write?gg=${encodeURIComponent(material.ggId)}`)
          }
        >
          글 쓰러가기
        </StepButton>
      </StepButtonRow>
    </section>
  );
};
