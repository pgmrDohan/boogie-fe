import {AdSlot} from "@/components";

import styles from "./AdCard.module.scss";

// A full-screen ad between text cards (was a preloaded AdMob native ad).
export const AdCard = ({slot}: {slot: string}) => (
  <section className={styles.card} aria-label="광고">
    <span className={styles.badge}>광고</span>
    <AdSlot slot={slot} className={styles.ad} />
  </section>
);
