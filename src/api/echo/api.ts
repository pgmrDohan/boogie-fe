import {http} from "@/api/client";

export interface Echo {
  id: number;
  title: string;
  description: string;
  author: string;
  image: string;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// 오늘의 여운 응답 타입
export interface LingeringTextResponse {
  _id: string;
  count: number;
  parentPostInfo: {
    owner: {
      _id?: string;
      id?: string;
      username?: string;
      profileImage?: string;
    };
    exposure: number | boolean;
    title: string;
    image?: string;
    cover?: {
      "image"?: string;
      "url"?: string;
      "color"?: string;
      "x_pos"?: string;
      "y_pos"?: string;
      "filter"?: string;
      "text-family"?: string;
    };
    html: string;
    text: string;
    scrap: number;
    selectedList?: unknown;
    star: boolean;
    generatedDate: string;
    writingContent?: unknown;
    from?: unknown;
    thanksTo?: string[];
    commentCount?: number;
    previousVersion?: unknown;
    numberOfTexts?: number;
    isInBlackHole?: boolean;
    whenToDelete?: string;
    allowComment: boolean;
    allowSearch: boolean;
    shine: number;
    label?: string;
  };
}

// 오늘의 빛내기 응답 타입
export interface MostShinedTextResponse {
  _id: string;
  viewCount?: number;
  completionSum?: number;
  readCount?: number;
  owner:
    | string
    | {_id?: string; id?: string; username?: string; profileImage?: string};
  exposure: number;
  title: string;
  image?: string;
  cover?: {
    "image"?: string;
    "url"?: string;
    "x_pos"?: string;
    "y_pos"?: string;
    "color"?: string;
    "filter"?: string;
    "text-family"?: string;
  };
  html: string;
  text: string;
  scrap: number;
  selectedList?: string[];
  star: boolean;
  generatedDate: string;
  writingContent?: unknown;
  from?: unknown;
  commentCount?: number;
  previousVersion?: unknown[];
  numberOfTexts?: number;
  isInBlackHole?: boolean;
  whenToDelete?: string;
  allowComment: boolean;
  allowSearch: boolean;
  shine: number;
  label?: string;
  tags?: string[];
}

// 오늘의 댓글 응답 타입
export interface MostShinedCommentTextInfo {
  _id?: string;
  id?: string;
  title?: string;
  image?: string;
  cover?: {
    image?: string;
    url?: string;
    color?: string;
    backgroundColor?: string;
  };
}

export interface MostShinedCommentResponse {
  _id?: string;
  text: MostShinedCommentTextInfo | Record<string, unknown>;
  parentComment?: Record<string, unknown>;
  owner:
    | string
    | {_id?: string; id?: string; username?: string; profileImage?: string};
  content: string;
  depth: number;
  isDeleted: boolean;
  shine: number;
  shinedUsers: string[];
}

// 200이면 본문을, 204(빈 응답)면 null을 돌려준다.
const getOrNull = async <T>(path: string): Promise<T | null> => {
  const data = await http.get<T | undefined>(path);
  return isObject(data) ? data : null;
};

/**
 * 오늘의 여운 가져오기
 * GET /text/lingering
 * @returns 200: 오늘 가장 많은 여운을 받은 글, 204: 오늘 작성된 여운 글이 없음
 */
export const getLingeringText = () =>
  getOrNull<LingeringTextResponse>("/text/lingering");

/**
 * 오늘의 빛내기 가져오기
 * GET /text/mostshined
 * @returns 200: 오늘 가장 많은 빛내기를 받은 글, 204: 오늘 작성된 글이 없음
 */
export const getMostShinedTexts = () =>
  getOrNull<MostShinedTextResponse>("/text/mostshined");

/**
 * 오늘의 댓글 가져오기
 * GET /comment/mostShined
 * @returns 200: 오늘 작성된 댓글 중 가장 많은 빛내기를 받은 댓글, 204: 오늘 작성된 댓글이 없음
 */
export const getMostShinedComment = () =>
  getOrNull<MostShinedCommentResponse>("/comment/mostShined");
