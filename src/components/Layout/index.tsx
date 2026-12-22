import {Outlet} from "react-router";

import styles from "./index.module.scss";

// The single mobile column every screen renders into.
export const Layout = () => (
  <div className={styles.app}>
    <Outlet />
  </div>
);
