import {useState} from "react";

import {IconProfileNo} from "@/assets/icons";
import {normalizeImageUrl} from "@/utils";

import styles from "./index.module.scss";

type AvatarProps = {
  // Raw profileImage from the API; normalized here.
  src?: string | null;
  // Diameter, as a --size-* token key. Without it the avatar is 40px unless
  // className sets --avatar-size.
  size?: 20 | 28 | 40 | 50 | 64 | 72;
  className?: string;
  alt?: string;
};

// Round profile photo with the default illustration when missing or broken.
export const Avatar = ({src, size, className, alt = ""}: AvatarProps) => {
  const url = normalizeImageUrl(src);
  const [failedUrl, setFailedUrl] = useState<string>();

  return (
    <span
      className={[styles.avatar, size && styles[`size${size}`], className]
        .filter(Boolean)
        .join(" ")}
    >
      {url && url !== failedUrl ? (
        <img
          className={styles.image}
          src={url}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <IconProfileNo className={styles.image} aria-hidden />
      )}
    </span>
  );
};
