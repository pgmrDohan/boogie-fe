import {TextCover} from "@/components/TextCover";

import styles from "./index.module.scss";

type CoverGridProps = {
  // Up to four cover URLs; missing cells show an empty tile.
  images: (string | undefined)[];
  className?: string;
};

const CELLS = [0, 1, 2, 3];

// 2x2 cover made from the first texts' images (API coverType 2). Fills its
// container, or stays square when the container has no height.
export const CoverGrid = ({images, className}: CoverGridProps) => (
  <div className={[styles.grid, className].filter(Boolean).join(" ")}>
    {CELLS.map((index) => (
      <TextCover key={index} image={images[index]} className={styles.cell} />
    ))}
  </div>
);
