import {useEffect} from "react";
import {Link, useNavigate} from "react-router";

import {
  type Notification as AppNotification,
  useNotificationsQuery,
} from "@/api/notification";
import {IconNotificationProfileDefault, IconSetting} from "@/assets/icons";
import {Header} from "@/components";
import {Events, timeAgo, track} from "@/utils";

import styles from "./index.module.scss";

// The server sends a link with each notification: an in-app path (or an
// absolute URL to this site) opens in the app, anything else in a new tab.
const openNotification = (
  url: string,
  navigate: ReturnType<typeof useNavigate>,
) => {
  if (!url) return;
  try {
    const target = new URL(url, window.location.origin);
    if (target.origin === window.location.origin)
      navigate(target.pathname + target.search + target.hash);
    else window.open(target.href, "_blank", "noopener");
  } catch {
    // Not a URL (e.g. an app deep link): nothing to open on the web.
  }
};

const NotificationItem = ({item}: {item: AppNotification}) => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className={styles.item}
      data-unread={!item.isRead || undefined}
      onClick={() => {
        track(Events.NOTIFICATION_ITEM_PRESSED, {is_read: item.isRead});
        openNotification(item.url, navigate);
      }}
    >
      <IconNotificationProfileDefault className={styles.avatar} aria-hidden />
      <span className={styles.content}>
        <span className={styles.title}>{item.title}</span>
        <span className={styles.description}>{item.description}</span>
        <time className={styles.date} dateTime={item.createdAt}>
          {timeAgo(item.createdAt)}
        </time>
      </span>
    </button>
  );
};

export default function Notifications() {
  const {data: notifications = []} = useNotificationsQuery();

  useEffect(() => {
    track(Events.SCREEN_VIEWED, {screen_name: "notification_screen"});
  }, []);

  return (
    <div className={styles.page}>
      <Header
        title="알림"
        bordered
        right={
          <Link
            to="/settings"
            className={styles.setting}
            aria-label="설정"
            onClick={() => track(Events.NOTIFICATION_SETTING_PRESSED)}
          >
            <IconSetting aria-hidden />
          </Link>
        }
      />
      {notifications.length > 0 ? (
        <ul>
          {notifications.map((item, index) => (
            <li key={`${item.createdAt}-${index}`}>
              <NotificationItem item={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>알림이 없습니다</p>
      )}
    </div>
  );
}
