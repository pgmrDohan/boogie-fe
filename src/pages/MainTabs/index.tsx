import {Link, NavLink, Outlet, useMatch} from "react-router";

import {
  IconFeed,
  IconFeedActive,
  IconFlip,
  IconFlipActive,
  IconHome,
  IconPlus,
  IconProfile,
} from "@/assets/icons";

import {useThemeColor} from "@/hooks";

import styles from "./index.module.scss";

const tabClass = ({isActive}: {isActive: boolean}) =>
  isActive ? `${styles.tab} ${styles.active}` : styles.tab;

// Layout for the four main tabs. Flip uses a dark tab bar.
export default function MainTabs() {
  const isFlip = !!useMatch("/flip");
  useThemeColor(isFlip ? "--color-black" : "--color-white");

  return (
    <>
      <Outlet />
      <nav
        className={isFlip ? `${styles.bar} ${styles.dark}` : styles.bar}
        aria-label="메인 메뉴"
      >
        <NavLink to="/home" className={tabClass}>
          {({isActive}) => (
            <>
              <IconHome className={isActive ? styles.filled : undefined} />홈
            </>
          )}
        </NavLink>
        <NavLink to="/feed" className={tabClass}>
          {({isActive}) => (
            <>
              {isActive ? <IconFeedActive /> : <IconFeed />}
              피드
            </>
          )}
        </NavLink>
        <Link to="/write" className={styles.create} aria-label="글쓰기">
          <IconPlus />
        </Link>
        <NavLink to="/flip" className={tabClass}>
          {({isActive}) => (
            <>
              {isActive ? <IconFlipActive /> : <IconFlip />}
              플립
            </>
          )}
        </NavLink>
        <NavLink to="/profile" end className={tabClass}>
          {({isActive}) => (
            <>
              <IconProfile className={isActive ? styles.filled : undefined} />
              프로필
            </>
          )}
        </NavLink>
      </nav>
    </>
  );
}
