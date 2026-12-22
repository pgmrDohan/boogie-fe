import dayjs from "dayjs";

// Exposure (visibility) of an article: 0 나만 보기, 1 익명, 2 친구, 3 전체.
export const getExposureLabel = (exposure?: number) => {
  switch (exposure) {
    case 1:
      return "익명";
    case 2:
      return "친구";
    case 3:
    case undefined:
      return "전체";
    default:
      return "나만 보기";
  }
};

export const isAnonymousExposure = (exposure?: number) => exposure === 1;

export const getProfileName = ({
  exposure,
  profileUsername,
  isOwner,
  myUsername,
}: {
  exposure?: number;
  profileUsername?: string;
  isOwner?: boolean;
  myUsername?: string;
}) => {
  if (exposure === 1) return "익명";
  if (profileUsername) return `${profileUsername} 지음`;
  if (isOwner && myUsername) return `${myUsername} 지음`;
  return "작성자";
};

export const getGeneratedAt = (generatedDate?: string) => {
  const parsed = generatedDate ? dayjs(generatedDate) : null;
  if (!parsed?.isValid()) return {date: "--.--.--", time: "--:--"};
  return {date: parsed.format("YYYY.MM.DD"), time: parsed.format("HH:mm")};
};

// Plain text of saved article HTML.
export const htmlToText = (html?: string) =>
  html && typeof window !== "undefined"
    ? (new DOMParser().parseFromString(html, "text/html").body.textContent ??
      "")
    : "";

// 220 words per minute, at least one minute.
export const getReadingTimeMinutes = (html?: string) => {
  const words = htmlToText(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
};
