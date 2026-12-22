import {useNavigate} from "react-router";

import {IconLeft, IconMenu} from "@/assets/icons";

import styles from "./ViewerHeader.module.scss";

type ViewerHeaderProps = {title: string; onMenu: () => void};

// Transparent over the cover; turns solid white as the article panel slides
// up under it (scroll-driven, see ViewerHeader.module.scss).
export const ViewerHeader = ({title, onMenu}: ViewerHeaderProps) => {
  const navigate = useNavigate();

  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.iconButton}
        aria-label="뒤로 가기"
        onClick={() => navigate(-1)}
      >
        <IconLeft />
      </button>
      <p className={styles.title}>{title}</p>
      <button
        type="button"
        className={styles.iconButton}
        aria-label="메뉴"
        onClick={onMenu}
      >
        <IconMenu />
      </button>
    </header>
  );
};
