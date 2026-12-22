import {Link} from "react-router";

import type {TextSearchItem} from "@/api/article";
import type {UserSearchResult} from "@/api/user";
import {IconLike} from "@/assets/icons";
import {ImageSearchEmpty} from "@/assets/images";
import {Avatar, Spinner, TextCover} from "@/components";
import {formatCount, timeAgo} from "@/utils";

import styles from "./SearchResults.module.scss";

export const SearchStatus = ({label}: {label?: string}) => (
  <div className={styles.status}>
    <Spinner size="lg" tone="brand" label="검색 중" />
    {label && <p className={styles.statusLabel}>{label}</p>}
  </div>
);

export const SearchEmpty = () => (
  <div className={styles.empty}>
    <img className={styles.emptyImage} src={ImageSearchEmpty} alt="" />
    <p className={styles.emptyText}>검색 결과가 없습니다</p>
  </div>
);

const coverColor = (cover: TextSearchItem["cover"]) =>
  cover && typeof cover === "object" ? cover.backgroundColor : undefined;

export const TextResultGrid = ({items}: {items: TextSearchItem[]}) => (
  <ul className={styles.grid}>
    {items.map((item) => (
      <li key={item.id}>
        <Link to={`/viewer/${item.id}`} className={styles.card}>
          <TextCover
            image={item.image}
            color={coverColor(item.cover)}
            alt={item.title}
            className={styles.cover}
          >
            {item.generatedDate && (
              <span className={styles.time}>{timeAgo(item.generatedDate)}</span>
            )}
          </TextCover>
          <span className={styles.footer}>
            <span className={styles.author}>
              <Avatar src={item.owner?.profileImage} size={20} />
              <span className={styles.name}>
                {item.owner?.username || "익명"}
              </span>
            </span>
            <span className={styles.likes}>
              <IconLike className={styles.likeIcon} aria-hidden />
              {formatCount(item.shine)}
            </span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

export const UserResultList = ({
  users,
  myId,
}: {
  users: UserSearchResult[];
  myId: string | null;
}) => (
  <ul className={styles.users}>
    {users.map((user) => (
      <li key={user.id}>
        <Link
          to={user.id === myId ? "/profile" : `/users/${user.id}`}
          className={styles.user}
        >
          <Avatar src={user.profileImage} size={40} />
          <span className={styles.userInfo}>
            <span className={styles.userName}>{user.username}</span>
            {user.description && (
              <span className={styles.userDescription}>{user.description}</span>
            )}
            <span className={styles.userStats}>
              팔로워 {formatCount(user.fellowerCount)}
            </span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);
