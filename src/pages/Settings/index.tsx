import {useQueryClient} from "@tanstack/react-query";
import {useState} from "react";
import {Link, useNavigate} from "react-router";

import {useUpdateNotificationSettingMutation} from "@/api/notification";
import {
  useDeleteUserMutation,
  useUpdateUserMutation,
  useUserInfoQuery,
} from "@/api/user";
import {IconArrowRightSmall, IconRight} from "@/assets/icons";
import {Avatar, Header, Toggle, useDialog} from "@/components";
import {Events, resetUser, session, storage, track} from "@/utils";

import styles from "./index.module.scss";

const INQUIRY_URL = "http://pf.kakao.com/_vvxfxhX/chat";

export default function Settings() {
  const navigate = useNavigate();
  const dialog = useDialog();
  const queryClient = useQueryClient();
  const {data: userInfo} = useUserInfoQuery();
  const {mutate: updateNotificationSetting} =
    useUpdateNotificationSettingMutation();
  const {mutate: updateUser} = useUpdateUserMutation();
  const {mutate: deleteUser, isPending: isDeleting} = useDeleteUserMutation();

  // Local values win once toggled; until then they come from the user info.
  const [notificationOverride, setNotificationOverride] = useState<boolean>();
  const [privateOverride, setPrivateOverride] = useState<boolean>();
  const notificationEnabled =
    notificationOverride ?? userInfo?.allowNotification ?? false;
  const profilePrivate = privateOverride ?? userInfo?.allowSearch === false;

  const handleNotificationToggle = (value: boolean) => {
    track(Events.SETTING_NOTIFICATION_TOGGLED, {enabled: value});
    setNotificationOverride(value);
    updateNotificationSetting(value, {
      onSuccess: (data) => setNotificationOverride(data.allowNotification),
    });
  };

  const handleProfilePrivateToggle = (value: boolean) => {
    track(Events.SETTING_PROFILE_PRIVATE_TOGGLED, {enabled: value});
    setPrivateOverride(value);
    updateUser({allowSearch: !value});
  };

  const handleLogout = () => {
    track(Events.SETTING_LOGOUT_PRESSED);
    session.clear();
    resetUser();
    queryClient.clear();
    navigate("/sign-in", {replace: true});
  };

  const handleDeleteUser = async () => {
    track(Events.SETTING_DELETE_ACCOUNT_PRESSED);
    const confirmed = await dialog.confirm({
      title: "탈퇴하기",
      message: "정말 탈퇴하시겠어요?\n탈퇴한 계정은 되돌릴 수 없어요.",
      confirmText: "탈퇴하기",
      cancelText: "취소",
      destructive: true,
    });
    if (!confirmed) return;
    deleteUser(undefined, {
      onSuccess: () => {
        session.clear();
        storage.remove("isShowGreeting");
        queryClient.clear();
        navigate("/sign-in", {replace: true});
      },
    });
  };

  return (
    <main className={styles.container}>
      <Header title="설정" bordered />

      <Link
        to="/profile/edit"
        className={styles.profile}
        onClick={() => track(Events.SETTING_PROFILE_PRESSED)}
      >
        <Avatar src={userInfo?.profileImage} size={50} />
        <span className={styles.nickname}>{userInfo?.username ?? ""}</span>
        <IconRight className={styles.profileArrow} aria-hidden />
      </Link>

      <section className={styles.section} aria-labelledby="settings-activity">
        <h2 id="settings-activity" className={styles.sectionTitle}>
          내 활동 관리
        </h2>
        <ul>
          <li>
            <Link
              to="/settings/routine"
              className={styles.item}
              onClick={() => track(Events.SETTING_ROUTINE_RESET_PRESSED)}
            >
              루틴 재설정
              <IconArrowRightSmall className={styles.arrow} aria-hidden />
            </Link>
          </li>
          <li className={styles.item}>
            알림 설정
            <Toggle
              value={notificationEnabled}
              onValueChange={handleNotificationToggle}
              label="알림 설정"
            />
          </li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="settings-privacy">
        <h2 id="settings-privacy" className={styles.sectionTitle}>
          공개 범위 및 보안
        </h2>
        <ul>
          <li className={styles.item}>
            프로필 비공개
            <Toggle
              value={profilePrivate}
              onValueChange={handleProfilePrivateToggle}
              label="프로필 비공개"
            />
          </li>
          <li>
            <Link
              to="/settings/blocked-users"
              className={styles.item}
              onClick={() => track(Events.SETTING_BLOCKED_USERS_PRESSED)}
            >
              차단된 사용자
              <IconArrowRightSmall className={styles.arrow} aria-hidden />
            </Link>
          </li>
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="settings-support">
        <h2 id="settings-support" className={styles.sectionTitle}>
          고객 지원
        </h2>
        <ul>
          <li>
            <a
              href={INQUIRY_URL}
              target="_blank"
              rel="noreferrer"
              className={styles.item}
              onClick={() => track(Events.SETTING_INQUIRY_PRESSED)}
            >
              문의하기
              <IconArrowRightSmall className={styles.arrow} aria-hidden />
            </a>
          </li>
          <li className={styles.item}>
            버전 정보
            <span className={styles.version}>v 1.0.0</span>
          </li>
        </ul>
      </section>

      <section
        className={`${styles.section} ${styles.last}`}
        aria-labelledby="settings-etc"
      >
        <h2 id="settings-etc" className={styles.sectionTitle}>
          기타
        </h2>
        <ul>
          <li>
            <button
              type="button"
              className={styles.item}
              onClick={handleLogout}
            >
              로그아웃
            </button>
          </li>
          <li>
            <button
              type="button"
              className={styles.item}
              disabled={isDeleting}
              onClick={handleDeleteUser}
            >
              {isDeleting ? "탈퇴 중..." : "탈퇴하기"}
            </button>
          </li>
        </ul>
      </section>
    </main>
  );
}
