import {useEffect, useState} from "react";
import {Link} from "react-router";

import {IconBookmark, IconSearch} from "@/assets/icons";
import {Pager, Tabs} from "@/components";
import {Events, track} from "@/utils";

import {
  ALL_CATEGORY,
  type Category,
  CategoryFilter,
} from "./components/CategoryFilter";
import {EchoHero} from "./components/EchoHero";
import {FeedCardList} from "./components/FeedCardList";
import {FollowPage} from "./components/FollowPage";
import styles from "./index.module.scss";

const TABS = [
  {key: "recommend", label: "추천"},
  {key: "follow", label: "펠로우"},
] as const;

// The Recommend tab opens on a dark hero under a transparent header. Scrolling
// the document slides the feed up under the header, which fills in white as it
// goes (CSS scroll-driven animation); the hero and the docked feed are the two
// scroll-snap rest points. The Follow tab has no hero and a solid header.
export default function Feed() {
  const [index, setIndex] = useState(0);
  const [category, setCategory] = useState<Category>(ALL_CATEGORY);
  const tab = TABS[index] ?? TABS[0];

  useEffect(() => {
    track(Events.SCREEN_VIEWED, {screen_name: "feed_screen"});
  }, []);

  const changeTab = (next: number) => {
    if (next === index) return;
    track(Events.FEED_TAB_SWITCHED, {from: tab.key, to: TABS[next]?.key});
    setIndex(next);
    window.scrollTo({top: 0});
  };

  return (
    <div className={styles.page} data-tab={tab.key}>
      <header className={styles.header}>
        <div className={styles.searchRow}>
          <Link
            to="/search"
            className={styles.search}
            aria-label="검색"
            onClick={() => track(Events.FEED_SEARCH_PRESSED)}
          >
            <IconSearch className={styles.searchIcon} aria-hidden />
            검색어를 입력하세요
          </Link>
          <Link
            to="/scraps"
            className={styles.scrap}
            aria-label="스크랩"
            onClick={() => track(Events.FEED_SCRAP_PRESSED)}
          >
            <IconBookmark aria-hidden />
          </Link>
        </div>
        <Tabs
          tabs={TABS}
          index={index}
          onIndexChange={changeTab}
          layout="inline"
          className={styles.tabs}
        />
      </header>

      {tab.key === "recommend" && <EchoHero className={styles.hero} />}

      <div className={styles.panel}>
        {tab.key === "recommend" && (
          <CategoryFilter
            value={category}
            onChange={setCategory}
            className={styles.filter}
          />
        )}
        <Pager
          index={index}
          onIndexChange={changeTab}
          swipeable={false}
          className={styles.pager}
        >
          <FeedCardList category={category} />
          <FollowPage />
        </Pager>
      </div>
    </div>
  );
}
