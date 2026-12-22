import {http} from "@/api/client";

export interface FeedTextOwner {
  _id?: string;
  id?: string;
  username?: string;
  profileImage?: string;
}

export interface FeedTextCover {
  "backgroundColor"?: string;
  "image"?: string;
  "color"?: string;
  "x_pos"?: "LEFT" | "MIDDLE" | "RIGHT";
  "y_pos"?: "UP" | "MIDDLE" | "DOWN";
  "filter"?: string;
  "text-family"?: string;
}

export interface FeedText {
  _id: string;
  title: string;
  text: string;
  owner: FeedTextOwner;
  viewCount?: number;
  scrap?: number;
  rankingScore?: number;
  exposure?: number;
  generatedDate: string;
  image?: string;
  cover?: FeedTextCover;
}

export interface FlipRecommendation {
  type?: string;
  score?: number;
}

export interface FlipText {
  _id?: string;
  id?: string;
  title?: string;
  text?: string;
  html?: string;
  label?: string;
  image?: string;
  cover?: FeedTextCover;
  owner?: FeedTextOwner;
  shine?: number;
  commentCount?: number;
  isShine?: boolean;
  /** `/text/flip` currently reports the caller's shine state on this field instead of `isShine`. */
  star?: boolean;
  generatedDate?: string;
  exposure?: number;
  allowComment?: boolean;
  viewCount?: number;
  recommendation?: FlipRecommendation;
  from?: string | null;
  googlePlaceId?: string | null;
  tmdbId?: string | null;
  isbn?: string | null;
}

/**
 * 피드 글 목록 가져오기
 * GET /text/feed
 */
/**
 * Flip 글 목록 가져오기
 * GET /text/flip
 */
export const getFlipTexts = async () => {
  const payload = await http.get<FlipText[] | {data?: FlipText[]}>(
    "/text/flip",
  );
  return Array.isArray(payload) ? payload : (payload.data ?? []);
};
