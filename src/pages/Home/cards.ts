import type {TextSearchItem} from "@/api/article";
import type {LogCover, LoggedText, LogTextOwner} from "@/api/log";
import {normalizeImageUrl} from "@/utils";

export const DEFAULT_AUTHOR_NAME = "작성자";

// One shape for every article card on the ForMe tab, whether it came from
// /text/search or from the view / scrap logs.
export type HomeCard = {
  id: string;
  title: string;
  text: string;
  generatedDate: string;
  shine: number;
  commentCount: number;
  score: number;
  imageUrl?: string;
  coverColor?: string;
  authorName: string;
  authorProfileImageUrl?: string;
};

type Cover = TextSearchItem["cover"] | LogCover;
type Owner = TextSearchItem["owner"] | LogTextOwner;

const toNumber = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const getCoverImageUrl = (cover?: Cover) =>
  typeof cover === "string"
    ? normalizeImageUrl(cover)
    : normalizeImageUrl(cover?.url);

const getCoverColor = (cover?: Cover) =>
  cover && typeof cover === "object" ? cover.backgroundColor : undefined;

const getOwner = (owner?: Owner) =>
  owner && typeof owner === "object" ? owner : undefined;

const toCard = (
  id: string,
  item: {
    title?: string;
    text?: string;
    generatedDate?: string;
    shine?: number | null;
    commentCount?: number | null;
    image?: string | null;
    cover?: Cover;
    owner?: Owner;
  },
): HomeCard => {
  const shine = toNumber(item.shine);
  const commentCount = toNumber(item.commentCount);
  const owner = getOwner(item.owner);

  return {
    id,
    title: item.title ?? "",
    text: item.text ?? "",
    generatedDate: item.generatedDate ?? "",
    shine,
    commentCount,
    score: shine + commentCount,
    imageUrl: normalizeImageUrl(item.image) ?? getCoverImageUrl(item.cover),
    coverColor: getCoverColor(item.cover),
    authorName: owner?.username || DEFAULT_AUTHOR_NAME,
    authorProfileImageUrl: normalizeImageUrl(owner?.profileImage),
  };
};

export const toSearchCard = (item: TextSearchItem) => toCard(item.id, item);

export const toLogCard = (text?: LoggedText | null): HomeCard | null => {
  const id = text?.id || text?._id;
  return text && id ? toCard(id, text) : null;
};
