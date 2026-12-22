import {type CSSProperties, useState} from "react";

import {
  type LingeringTextResponse,
  type MostShinedCommentResponse,
  type MostShinedCommentTextInfo,
  type MostShinedTextResponse,
  useLingeringTextQuery,
  useMostShinedCommentQuery,
  useMostShinedTextsQuery,
} from "@/api/echo";
import {IconFlame} from "@/assets/icons";
import {Pager, Spinner, TextCover} from "@/components";
import {useContentVisibility} from "@/hooks";
import {getEchoCoverImage, normalizeImageUrl} from "@/utils";

import styles from "./EchoHero.module.scss";

type DisplayEcho = {
  id: string;
  badge: string;
  title: string;
  description: string;
  author: string;
  image?: string;
  // For moderation filtering.
  textId?: string;
  ownerId?: string;
};

type Owner = MostShinedTextResponse["owner"] | undefined;

const getOwner = (owner: Owner) =>
  !owner || typeof owner === "string" ? undefined : owner;

const coverImage = (source: {
  image?: string;
  cover?: {image?: string; url?: string};
}) =>
  normalizeImageUrl(
    getEchoCoverImage({image: source.image, cover: source.cover}),
  );

const toLingeringEcho = (data: LingeringTextResponse): DisplayEcho => {
  const post = data.parentPostInfo;
  return {
    id: `lingering-${data._id}`,
    badge: "오늘의 여운",
    title: post.title,
    description: post.text?.substring(0, 50) || "",
    author: post.owner?.username || "익명",
    image: coverImage(post),
    ownerId: post.owner?.id ?? post.owner?._id,
  };
};

const toMostShinedEcho = (data: MostShinedTextResponse): DisplayEcho => {
  const owner = getOwner(data.owner);
  return {
    id: `mostshined-${data._id}`,
    badge: "오늘의 빛내기",
    title: data.title,
    description: data.text?.substring(0, 50) || "",
    author: owner?.username || "익명",
    image: coverImage(data),
    textId: data._id,
    ownerId: owner?.id ?? owner?._id,
  };
};

const toCommentEcho = (data: MostShinedCommentResponse): DisplayEcho => {
  const text = (
    typeof data.text === "object" && data.text !== null ? data.text : {}
  ) as MostShinedCommentTextInfo;
  const owner = getOwner(data.owner);
  const textId = text.id ?? text._id;
  return {
    id: `comment-${data._id ?? textId ?? "unknown"}`,
    badge: "오늘의 댓글",
    title: text.title || "오늘의 댓글",
    description: data.content?.substring(0, 50) || "",
    author: owner?.username || "익명",
    image: coverImage(text),
    textId,
    ownerId: owner?.id ?? owner?._id,
  };
};

// The cover is also the dimmed full-bleed backdrop (a CSS background, so the
// dimming layers stack on it without extra elements).
const EchoCard = ({echo}: {echo: DisplayEcho}) => (
  <article
    className={styles.card}
    style={
      echo.image
        ? ({
            "--echo-image": `url(${JSON.stringify(echo.image)})`,
          } as CSSProperties)
        : undefined
    }
  >
    <div className={styles.box}>
      <div className={styles.body}>
        <span className={styles.badge}>
          <IconFlame className={styles.flame} aria-hidden />
          {echo.badge}
        </span>
        <div className={styles.copy}>
          <h2 className={styles.title}>{echo.title}</h2>
          <p className={styles.description}>{echo.description}</p>
        </div>
        <p className={styles.author}>
          <span className={styles.avatar} aria-hidden />
          {echo.author} 지음
        </p>
      </div>
      <TextCover
        image={echo.image}
        className={styles.thumbnail}
        loading="eager"
      />
    </div>
  </article>
);

// Today's lingering text, most shined text and most shined comment, as a
// swipeable carousel. It sits under the transparent feed header.
export const EchoHero = ({className}: {className?: string}) => {
  const isContentVisible = useContentVisibility();
  const [current, setCurrent] = useState(0);

  const lingering = useLingeringTextQuery();
  const mostShined = useMostShinedTextsQuery();
  const comment = useMostShinedCommentQuery();

  const isLoading =
    lingering.isLoading || mostShined.isLoading || comment.isLoading;
  const echoes = [
    lingering.data && toLingeringEcho(lingering.data),
    mostShined.data && toMostShinedEcho(mostShined.data),
    comment.data && toCommentEcho(comment.data),
  ].filter(
    (echo): echo is DisplayEcho =>
      !!echo && isContentVisible(echo.textId, echo.ownerId),
  );

  const index = Math.min(current, Math.max(echoes.length - 1, 0));
  const rootClass = [styles.hero, className].filter(Boolean).join(" ");

  if (isLoading || echoes.length === 0) {
    return (
      <section
        className={rootClass}
        aria-label="오늘의 콘텐츠"
        aria-busy={isLoading}
      >
        <div className={styles.status}>
          {isLoading ? (
            <Spinner size="lg" tone="dark" />
          ) : (
            <p>오늘의 콘텐츠가 없습니다</p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={rootClass} aria-label="오늘의 콘텐츠">
      <Pager
        index={index}
        onIndexChange={setCurrent}
        className={styles.carousel}
      >
        {echoes.map((echo) => (
          <EchoCard key={echo.id} echo={echo} />
        ))}
      </Pager>
      {echoes.length > 1 && (
        <div className={styles.dots}>
          {echoes.map((echo, i) => (
            <button
              key={echo.id}
              type="button"
              className={styles.dot}
              aria-label={echo.badge}
              aria-current={i === index}
              onClick={() => setCurrent(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
};
