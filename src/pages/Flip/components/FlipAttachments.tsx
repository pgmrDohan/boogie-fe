import {IconLocation, IconMail} from "@/assets/icons";
import {TextCover} from "@/components";

import type {AttachedContent, AttachedPlace} from "@/api/external";

import styles from "./FlipAttachments.module.scss";

type FlipAttachmentsProps = {
  // Title of the text this one answers ("여운 글").
  fromTitle?: string;
  place?: AttachedPlace | null;
  content?: AttachedContent | null;
};

// What the text is attached to. It sits at the start of the article flow, so
// it only appears on the first page.
export const FlipAttachments = ({
  fromTitle,
  place,
  content,
}: FlipAttachmentsProps) => {
  if (!fromTitle && !place && !content) return null;

  return (
    <div className={styles.attachments}>
      {fromTitle && (
        <p className={styles.from}>
          <span className={styles.fromBadge}>
            <IconMail className={styles.mailIcon} aria-hidden />
            From
          </span>
          <span className={styles.ellipsis}>{fromTitle}</span>
        </p>
      )}
      {place && (
        <p className={styles.place}>
          <IconLocation className={styles.placeIcon} aria-hidden />
          <span className={styles.ellipsis}>{place.name}</span>
        </p>
      )}
      {content && (
        <div className={styles.content}>
          <TextCover image={content.image} className={styles.thumbnail} />
          <div className={styles.contentInfo}>
            <p className={`${styles.contentTitle} ${styles.ellipsis}`}>
              {content.title}
            </p>
            <p className={styles.contentMeta}>
              {[content.type, content.author, content.year]
                .filter(Boolean)
                .map((part) => (
                  <span key={part} className={styles.ellipsis}>
                    {part}
                  </span>
                ))}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
