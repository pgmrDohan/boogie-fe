import {Link} from "react-router";

import styles from "./index.module.scss";

export default function NotFound() {
  return (
    <main className={styles.container}>
      <p className={styles.title}>페이지를 찾을 수 없어요</p>
      <Link to="/" className={styles.link}>
        처음으로
      </Link>
    </main>
  );
}
