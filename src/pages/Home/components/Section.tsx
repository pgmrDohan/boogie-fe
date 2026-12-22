import type {ReactNode} from "react";

import styles from "./Section.module.scss";

type SectionProps = {
  title: string;
  // Bold suffix after the title ("Top3").
  strong?: string;
  description?: string;
  children: ReactNode;
};

export const Section = ({
  title,
  strong,
  description,
  children,
}: SectionProps) => (
  <section>
    <h2 className={styles.title}>
      {title}
      {strong && <strong className={styles.strong}>{strong}</strong>}
    </h2>
    {description && <p className={styles.description}>{description}</p>}
    <div className={styles.body}>{children}</div>
  </section>
);
