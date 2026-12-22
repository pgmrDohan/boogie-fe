import {useQueryClient} from "@tanstack/react-query";
import {useCallback, useEffect, useRef, useState} from "react";
import {Link} from "react-router";

import {IconBell, IconBookmark, IconSetting, LogoText} from "@/assets/icons";
import {Header, headerStyles, Pager, Tabs} from "@/components";
import {useSession} from "@/hooks";
import {Events, track} from "@/utils";

import {ForMe} from "./components/ForMe";
import {Report} from "./components/Report";
import {WelcomeModal} from "./components/WelcomeModal";
import styles from "./index.module.scss";

const TABS = [
  {key: "forme", label: "나를 위한"},
  {key: "report", label: "리포트"},
] as const;

// Refreshed every time the tab is opened, as the RN focus effect did.
const REFRESH_KEYS = [
  ["user", "info"],
  ["text", "search"],
  ["log"],
  ["gg", "my"],
  ["yg", "today"],
];

export default function Home() {
  const queryClient = useQueryClient();
  const {userId} = useSession();
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);

  useEffect(() => {
    track(Events.SCREEN_VIEWED, {screen_name: "home_screen"});
  }, []);

  useEffect(() => {
    for (const queryKey of REFRESH_KEYS) {
      void queryClient.refetchQueries({queryKey, type: "active"});
    }
  }, [queryClient]);

  // Called for tab clicks and for swipes that settle on another page.
  const changeTab = useCallback((next: number) => {
    if (next === indexRef.current) return;
    track(Events.HOME_TAB_SWITCHED, {
      from: TABS[indexRef.current]?.key,
      to: TABS[next]?.key,
    });
    indexRef.current = next;
    setIndex(next);
    // Both tabs share the document scroll; start the new one at its top.
    window.scrollTo({top: 0});
  }, []);

  return (
    <main className={styles.page}>
      <Header
        left={
          <h1 className={styles.logo}>
            <LogoText aria-hidden />
            <span className="sr-only">부기</span>
          </h1>
        }
        right={
          <>
            <Link
              to="/notifications"
              className={headerStyles.iconButton}
              aria-label="알림"
              onClick={() => track(Events.HOME_NOTIFICATION_PRESSED)}
            >
              <IconBell />
            </Link>
            <Link
              to="/scraps"
              className={headerStyles.iconButton}
              aria-label="스크랩"
              onClick={() => track(Events.HOME_SCRAP_PRESSED)}
            >
              <IconBookmark />
            </Link>
            <Link
              to="/settings"
              className={headerStyles.iconButton}
              aria-label="설정"
              onClick={() => track(Events.HOME_SETTING_PRESSED)}
            >
              <IconSetting />
            </Link>
          </>
        }
      />
      <Tabs
        tabs={TABS}
        index={index}
        onIndexChange={changeTab}
        layout="inline"
        className={styles.tabs}
      />
      <Pager index={index} onIndexChange={changeTab} className={styles.pager}>
        {userId ? <ForMe userId={userId} /> : null}
        {userId ? <Report userId={userId} /> : null}
      </Pager>
      <WelcomeModal />
    </main>
  );
}
